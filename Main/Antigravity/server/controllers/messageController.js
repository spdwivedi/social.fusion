const Message = require('../models/Message');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate('friends', 'username fullName avatarUrl status lastSeen bio');

    const conversations = [];
    if (user && user.friends) {
      for (const friend of user.friends) {
        const lastMsg = await Message.findOne({
          $or: [
            { senderId: userId, recipientId: friend._id },
            { senderId: friend._id, recipientId: userId }
          ]
        }).sort({ timestamp: -1 });

        conversations.push({
          _id: friend._id,
          username: friend.username,
          fullName: friend.fullName,
          avatarUrl: friend.avatarUrl,
          status: friend.status,
          lastSeen: friend.lastSeen,
          lastMessage: lastMsg ? (lastMsg.content || 'Sent a media attachment') : 'Start a conversation!',
          timestamp: lastMsg ? new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
          unread: 0
        });
      }
    }

    res.json(conversations);
  } catch (error) {
    console.error('Get Conversations Error:', error);
    res.status(500).json({ message: 'Failed to fetch conversations' });
  }
};

const getMessageThread = async (req, res) => {
  try {
    const userId = req.user.id;
    const { targetUserId } = req.params;

    const messages = await Message.find({
      $or: [
        { senderId: userId, recipientId: targetUserId },
        { senderId: targetUserId, recipientId: userId }
      ]
    }).sort({ timestamp: 1 });

    res.json(messages);
  } catch (error) {
    console.error('Get Messages Error:', error);
    res.status(500).json({ message: 'Failed to fetch messages' });
  }
};

const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { recipientId, content, mediaUrl, isSnap } = req.body;

    if (!recipientId || (!content && !mediaUrl)) {
      return res.status(400).json({ message: 'Recipient and content are required' });
    }

    const newMessage = await Message.create({
      senderId,
      recipientId,
      content: content || '',
      status: 'sent',
      timestamp: new Date()
    });

    await AuditLog.create({
      eventType: 'message_sent',
      userId: senderId,
      targetId: recipientId,
      payload: { content, mediaUrl, isSnap }
    });

    res.status(201).json(newMessage);
  } catch (error) {
    console.error('Send Message Error:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
};

module.exports = {
  getConversations,
  getMessageThread,
  sendMessage
};
