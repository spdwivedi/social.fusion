const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  ipAddress: { type: String, default: '127.0.0.1' },
  deviceInfo: { type: String, default: 'Unknown Device' },
  payloadData: { type: mongoose.Schema.Types.Mixed },
  eventType: { type: String }, // Backwards compatibility for existing logs
  timestamp: { type: Date, default: Date.now }
});

auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
