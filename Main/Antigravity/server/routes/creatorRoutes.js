const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');
const { getCreatorDirectory, getCreatorSystemLogs } = require('../controllers/creatorController');

// Creator Role Middleware
const creatorAuth = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'creator') {
      return res.status(403).json({ message: 'Access denied: Creator role required' });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: 'Auth middleware error' });
  }
};

router.get('/users', authMiddleware, creatorAuth, getCreatorDirectory);
router.get('/logs', authMiddleware, creatorAuth, getCreatorSystemLogs);

module.exports = router;
