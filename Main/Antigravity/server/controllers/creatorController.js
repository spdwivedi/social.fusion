const User = require('../models/User');
const Message = require('../models/Message');
const Snap = require('../models/Snap');
const Post = require('../models/Post');
const AuditLog = require('../models/AuditLog');

// Global socket map exported from server.js if needed, or helper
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
    const { category = 'all' } = req.query;

    const [messages, snaps, posts, auditLogs] = await Promise.all([
      Message.find({}).populate('senderId recipientId', 'username email').sort({ timestamp: -1 }).limit(100),
      Snap.find({}).populate('senderId recipientId', 'username email').sort({ createdAt: -1 }).limit(100),
      Post.find({}).populate('authorId', 'username email role').sort({ createdAt: -1 }).limit(100),
      AuditLog.find({}).populate('userId', 'username email').sort({ timestamp: -1 }).limit(200)
    ]);

    res.json({
      messages,
      snaps,
      posts,
      auditLogs
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch creator system logs' });
  }
};

module.exports = {
  getLiveUsers,
  getCreatorDirectory,
  getCreatorSystemLogs
};
