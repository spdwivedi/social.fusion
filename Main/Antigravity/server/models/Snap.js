const mongoose = require('mongoose');

const snapSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mediaUrl: { type: String, required: true },
  viewed: { type: Boolean, default: false },
  expiresAt: { type: Date }
}, { timestamps: true });

snapSchema.index({ recipientId: 1, viewed: 1 });
snapSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, sparse: true });

module.exports = mongoose.model('Snap', snapSchema);
