const Snap = require('../models/Snap');
const Post = require('../models/Post');
const AuditLog = require('../models/AuditLog');
const { uploadToR2 } = require('../config/r2Storage');

const sendSnap = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { recipientIds = [], isStory = false, mediaUrl: inputMediaUrl } = req.body;

    let mediaUrl = inputMediaUrl;
    if (req.file) {
      mediaUrl = await uploadToR2(req.file.buffer, req.file.mimetype, 'snaps');
    }

    if (!mediaUrl) {
      return res.status(400).json({ message: 'Media image or video is required' });
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const parsedRecipients = Array.isArray(recipientIds)
      ? recipientIds
      : JSON.parse(recipientIds || '[]');

    if (isStory) {
      await Post.create({
        authorId: senderId,
        content: 'Published a new Snapchat Story! 🔥',
        mediaUrls: [mediaUrl]
      });
    }

    const createdSnaps = [];
    for (const rId of parsedRecipients) {
      const snap = await Snap.create({
        senderId,
        recipientId: rId,
        mediaUrl,
        viewed: false,
        expiresAt
      });
      createdSnaps.push(snap);

      await AuditLog.create({
        eventType: 'snap_sent',
        userId: senderId,
        targetId: rId,
        payload: { mediaUrl, isStory }
      });
    }

    res.status(201).json({
      message: `Snap successfully sent to ${parsedRecipients.length} recipients${isStory ? ' and posted to Story' : ''}!`,
      snaps: createdSnaps
    });
  } catch (error) {
    console.error('Send Snap Error:', error);
    res.status(500).json({ message: 'Failed to send snap' });
  }
};

const getActiveSnaps = async (req, res) => {
  try {
    const userId = req.user.id;
    const snaps = await Snap.find({
      $or: [{ senderId: userId }, { recipientId: userId }],
      expiresAt: { $gt: new Date() }
    })
      .populate('senderId', 'username avatarUrl')
      .populate('recipientId', 'username avatarUrl')
      .sort({ createdAt: -1 });

    res.json(snaps);
  } catch (error) {
    console.error('Get Active Snaps Error:', error);
    res.status(500).json({ message: 'Failed to fetch active snaps' });
  }
};

const viewSnap = async (req, res) => {
  try {
    const { id } = req.params;
    const snap = await Snap.findById(id);
    if (!snap) return res.status(404).json({ message: 'Snap not found' });

    snap.viewed = true;
    await snap.save();

    await AuditLog.create({
      eventType: 'snap_viewed',
      userId: req.user.id,
      targetId: snap.senderId,
      payload: { snapId: id, mediaUrl: snap.mediaUrl }
    });

    res.json({ message: 'Snap viewed and logged for auto-deletion', snap });
  } catch (err) {
    console.error('View Snap Error:', err);
    res.status(500).json({ message: 'Failed to view snap' });
  }
};

module.exports = {
  sendSnap,
  getActiveSnaps,
  viewSnap
};
