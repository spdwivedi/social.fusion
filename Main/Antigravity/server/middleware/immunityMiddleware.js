const User = require('../models/User');

const protectImmunity = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId || req.body.userId || req.query.userId;
    if (!targetUserId) return next();

    const targetUser = await User.findById(targetUserId);
    if (targetUser && targetUser.role === 'supreme_creator') {
      return res.status(403).json({
        message: 'Supreme Creator accounts possess absolute immunity and cannot be modified by any admin or creator account.'
      });
    }

    next();
  } catch (err) {
    console.error('Immunity Middleware Error:', err);
    res.status(500).json({ message: 'Failed to verify immunity status' });
  }
};

module.exports = { protectImmunity };
