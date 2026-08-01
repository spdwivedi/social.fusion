const mongoose = require('mongoose');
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

    if (!targetUserId || !mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(200).json([]);
    }

    const messages = await Message.find({
      $or: [
        { senderId: userId, recipientId: targetUserId },
        { senderId: targetUserId, recipientId: userId }
      ]
    }).sort({ timestamp: 1 });

    const formattedMessages = (messages || []).map(msg => ({
      _id: msg._id,
      senderId: msg.senderId?.toString() || msg.sender?._id?.toString(),
      recipientId: msg.recipientId?.toString() || msg.recipient?._id?.toString(),
      content: msg.content,
      mediaUrl: msg.mediaUrl,
      isSnap: msg.isSnap,
      timestamp: msg.timestamp || msg.createdAt,
      status: msg.status
    }));
    return res.status(200).json(formattedMessages);
  } catch (error) {
    console.error('Get Messages Error:', error);
    return res.status(200).json([]);
  }
}

const sendMessage = async (req, res) => {
  try {
    const senderId = req.user.id;
    const { recipientId, content, mediaUrl, isSnap } = req.body;

    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ message: 'Invalid recipient ID format' });
    }

    if (!content && !mediaUrl) {
      return res.status(400).json({ message: 'Content or mediaUrl is required' });
    }

    const newMessage = await Message.create({
      senderId,
      recipientId,
      content: content || '',
      mediaUrl: mediaUrl || '',
      isSnap: isSnap || false,
      status: 'sent',
      timestamp: new Date()
    });

    await AuditLog.create({
      eventType: 'message_sent',
      action: 'SEND_MESSAGE',
      userId: senderId,
      targetId: recipientId,
      payload: { content, mediaUrl, isSnap }
    });

    return res.status(201).json(newMessage);
  } catch (error) {
    console.error('Send Message Error:', error);
    return res.status(500).json({ message: 'Failed to send message' });
  }
}

const unsendMessage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const message = await Message.findById(id);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.senderId.toString() !== userId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to delete this message' });
    }

    await Message.findByIdAndDelete(id);

    await AuditLog.create({
      eventType: 'message_deleted',
      action: 'UNSEND_MESSAGE',
      userId: userId,
      payloadData: { messageId: id }
    });

    res.status(200).json({ message: 'Message deleted successfully', deletedId: id });
  } catch (error) {
    console.error('Unsend Message Error:', error);
    res.status(500).json({ message: 'Failed to delete message' });
  }
};

module.exports = {
  getConversations,
  getMessageThread,
  sendMessage,
  unsendMessage
};
