const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');
const {
  getCreatorDirectory,
  getCreatorSystemLogs,
  getR2Inventory,
  getGDriveBackups,
  triggerGDriveBackup,
  getServerHealth,
  getForensics
} = require('../controllers/creatorController');

// Creator / Supreme Creator Role Middleware
const creatorAuth = async (req, res, next) => {
  try {
    const userId = req.user?.userId || req.user?.id || req.user?._id;
    const user = await User.findById(userId);
    if (!user || (user.role !== 'creator' && user.role !== 'supreme_creator' && user.role !== 'admin')) {
      return res.status(403).json({ message: 'Access denied: Creator or Supreme Creator role required' });
    }
    req.userDoc = user;
    next();
  } catch (err) {
    res.status(500).json({ message: 'Auth middleware error' });
  }
};

router.get('/users', authMiddleware, creatorAuth, getCreatorDirectory);
router.get('/logs', authMiddleware, creatorAuth, getCreatorSystemLogs);

// Stage 1 Telemetry & Forensics Endpoints
router.get('/r2-inventory', authMiddleware, creatorAuth, getR2Inventory);
router.get('/gdrive-backups', authMiddleware, creatorAuth, getGDriveBackups);
router.post('/trigger-gdrive-backup', authMiddleware, creatorAuth, triggerGDriveBackup);
router.get('/server-health', authMiddleware, creatorAuth, getServerHealth);
router.get('/forensics', authMiddleware, creatorAuth, getForensics);

module.exports = router;
