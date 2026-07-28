const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');

const ADMIN_SECRET = process.env.ADMIN_SECRET_KEY || 'admin_portal_override_passcode_99';

const adminAuth = (req, res, next) => {
  const secret = req.headers['x-admin-secret'] || req.query.adminKey;
  if (secret === ADMIN_SECRET) {
    return next();
  }
  return res.status(403).json({ message: 'Forbidden: Invalid Admin Secret Key' });
};

router.get('/audit-logs', adminAuth, async (req, res) => {
  try {
    const { eventType, limit = 100 } = req.query;
    const query = eventType ? { eventType } : {};
    const logs = await AuditLog.find(query)
      .populate('userId', 'username email avatarUrl')
      .populate('targetId', 'username email')
      .sort({ timestamp: -1 })
      .limit(parseInt(limit));
    res.json(logs);
  } catch (error) {
    console.error('AuditLog Fetch Error:', error);
    res.status(500).json({ message: 'Failed to fetch audit logs' });
  }
});

module.exports = router;
