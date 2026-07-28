const mongoose = require('mongoose');

const snapSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mediaUrl: { type: String, required: true },
  viewed: { type: Boolean, default: false },
  expiresAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Snap', snapSchema);
