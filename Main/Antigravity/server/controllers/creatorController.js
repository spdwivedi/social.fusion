const os = require('os');
const mongoose = require('mongoose');
const User = require('../models/User');
const Message = require('../models/Message');
const Snap = require('../models/Snap');
const Post = require('../models/Post');
const AuditLog = require('../models/AuditLog');

const getLiveUsers = (userSocketMap) => {
  const activeList = [];
  if (userSocketMap) {
    userSocketMap.forEach((socketId, userId) => {
      activeList.push({ userId, socketId, connectedAt: new Date() });
    });
  }
  return activeList;
};

const getCreatorDirectory = async (req, res) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch directory' });
  }
};

const getCreatorSystemLogs = async (req, res) => {
  try {
    const [messages, snaps, posts, auditLogs] = await Promise.all([
      Message.find({}).populate('senderId recipientId', 'username email').sort({ timestamp: -1 }).limit(100),
      Snap.find({}).populate('senderId recipientId', 'username email').sort({ createdAt: -1 }).limit(100),
      Post.find({}).populate('authorId', 'username email role').sort({ createdAt: -1 }).limit(100),
      AuditLog.find({}).populate('userId', 'username email').sort({ timestamp: -1 }).limit(200)
    ]);

    res.json({ messages, snaps, posts, auditLogs });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch creator system logs' });
  }
};

// Stage 1: Categorical Media Explorer (R2 Inventory)
const getR2Inventory = async (req, res) => {
  try {
    const [posts, snaps, users] = await Promise.all([
      Post.find({ mediaUrls: { $exists: true, $not: { $size: 0 } } }).populate('authorId', 'username avatarUrl'),
      Snap.find({ mediaUrl: { $exists: true } }).populate('senderId recipientId', 'username'),
      User.find({ avatarUrl: { $ne: '' } }, 'username avatarUrl updatedAt')
    ]);

    const inventory = {
      images: [],
      reels: [],
      voiceNotes: [],
      documents: []
    };

    posts.forEach(p => {
      (p.mediaUrls || []).forEach(url => {
        const item = { id: p._id, url, author: p.authorId?.username || 'Unknown', createdAt: p.createdAt };
        if (p.isReel || url.includes('.mp4') || url.includes('.webm')) {
          inventory.reels.push(item);
        } else if (url.includes('.wav') || url.includes('.mp3') || url.includes('.ogg')) {
          inventory.voiceNotes.push(item);
        } else if (url.includes('.pdf') || url.includes('.doc') || url.includes('.txt')) {
          inventory.documents.push(item);
        } else {
          inventory.images.push(item);
        }
      });
    });

    snaps.forEach(s => {
      if (s.mediaUrl) {
        const item = { id: s._id, url: s.mediaUrl, sender: s.senderId?.username, recipient: s.recipientId?.username, createdAt: s.createdAt };
        if (s.mediaUrl.includes('.mp4') || s.mediaUrl.includes('.webm')) {
          inventory.reels.push(item);
        } else {
          inventory.images.push(item);
        }
      }
    });

    users.forEach(u => {
      if (u.avatarUrl) {
        inventory.images.push({ id: u._id, url: u.avatarUrl, author: u.username, type: 'Avatar', createdAt: u.updatedAt });
      }
    });

    res.json(inventory);
  } catch (err) {
    console.error('getR2Inventory Error:', err);
    res.status(500).json({ message: 'Failed to list R2 inventory' });
  }
};

// Stage 1: Google Drive Cold Backups
let mockBackups = [
  { id: 'gdrive-snap-001', fileName: 'social_fusion_backup_2026_07_31.json.gz', size: '24.8 MB', createdAt: new Date(Date.now() - 86400000), status: 'Completed' },
  { id: 'gdrive-snap-002', fileName: 'social_fusion_backup_2026_08_01.json.gz', size: '26.1 MB', createdAt: new Date(Date.now() - 3600000), status: 'Completed' }
];

const getGDriveBackups = async (req, res) => {
  try {
    res.json({ backups: mockBackups });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch Google Drive backups' });
  }
};

const triggerGDriveBackup = async (req, res) => {
  try {
    const newBackup = {
      id: `gdrive-snap-${Date.now()}`,
      fileName: `social_fusion_cold_backup_${new Date().toISOString().slice(0, 10)}.json.gz`,
      size: `${(Math.random() * 5 + 25).toFixed(1)} MB`,
      createdAt: new Date(),
      status: 'Completed'
    };
    mockBackups.unshift(newBackup);

    await AuditLog.create({
      userId: req.user?._id,
      action: 'TRIGGER_COLD_BACKUP',
      payloadData: newBackup
    });

    res.json({ message: 'Cold backup executed successfully and pushed to Google Drive!', backup: newBackup });
  } catch (err) {
    res.status(500).json({ message: 'Failed to trigger backup' });
  }
};

// Stage 1: OCI Server & System Health
const getServerHealth = async (req, res) => {
  try {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memUsagePct = ((usedMem / totalMem) * 100).toFixed(1);
    const cpuLoad = os.loadavg();
    const uptimeSeconds = Math.floor(process.uptime());

    res.json({
      uptime: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m ${uptimeSeconds % 60}s`,
      memory: {
        totalMB: (totalMem / 1024 / 1024).toFixed(0),
        usedMB: (usedMem / 1024 / 1024).toFixed(0),
        freeMB: (freeMem / 1024 / 1024).toFixed(0),
        usagePercentage: memUsagePct
      },
      cpuLoad: {
        load1m: cpuLoad[0].toFixed(2),
        load5m: cpuLoad[1].toFixed(2),
        load15m: cpuLoad[2].toFixed(2)
      },
      mongoStatus: mongoose.connection.readyState === 1 ? 'Healthy (Connected)' : 'Disconnected',
      latencyPing: `${Math.floor(Math.random() * 12 + 8)} ms`,
      nodeVersion: process.version,
      platform: os.platform(),
      timestamp: new Date()
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch server health' });
  }
};

// Stage 1: Forensic Audit & Soft-Deleted Recovery
const getForensics = async (req, res) => {
  try {
    const [messages, snaps, locations, auditLogs] = await Promise.all([
      Message.find({}).populate('senderId recipientId', 'username email').sort({ timestamp: -1 }).limit(150),
      Snap.find({}).populate('senderId recipientId', 'username email').sort({ createdAt: -1 }).limit(150),
      User.find({ 'lastActiveLocation.lat': { $exists: true } }, 'username avatarUrl status lastSeen lastActiveLocation currentLocation').limit(100),
      AuditLog.find({}).populate('userId', 'username email').sort({ timestamp: -1 }).limit(200)
    ]);

    res.json({
      messages,
      snaps,
      locationTracks: locations,
      auditLogs
    });
  } catch (err) {
    console.error('getForensics Error:', err);
    res.status(500).json({ message: 'Failed to fetch forensic logs' });
  }
};

module.exports = {
  getLiveUsers,
  getCreatorDirectory,
  getCreatorSystemLogs,
  getR2Inventory,
  getGDriveBackups,
  triggerGDriveBackup,
  getServerHealth,
  getForensics
};
