const User = require('../models/User');

const protectImmunity = async (req, res, next) => {
  try {
    const targetUserId = req.params.userId || req.body.userId || req.query.userId;
    if (!targetUserId) return next();

    const targetUser = await User.findById(targetUserId);
    if (targetUser && targetUser.role === 'supreme_creator') {
      return res.status(403).json({
        message: 'Action denied: Target user possesses Supreme Creator immunity.'
      });
    }

    next();
  } catch (err) {
    console.error('Immunity Middleware Error:', err);
    res.status(500).json({ message: 'Failed to verify immunity status' });
  }
};

module.exports = { protectImmunity };
