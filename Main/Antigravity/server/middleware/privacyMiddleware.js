const User = require('../models/User');

/**
 * Middleware to check if the current user can access content (posts, reels, profile) of a target user.
 * Public accounts (isPrivate === false): Visible to everyone.
 * Private accounts (isPrivate === true): Visible ONLY if current user is in target user's followers array or is self.
 */
const canAccessContent = async (req, res, next) => {
  try {
    const currentUserId = req.user ? req.user.id : null;
    const targetUserId = req.params.userId || req.params.id || req.body.targetUserId || req.body.authorId;

    if (!targetUserId || targetUserId === currentUserId) {
      return next();
    }

    const targetUser = await User.findById(targetUserId).select('isPrivate followers');
    if (!targetUser) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    if (targetUser.isPrivate) {
      const isFollower = (targetUser.followers || []).some(id => id.toString() === currentUserId.toString());
      if (!isFollower) {
        return res.status(403).json({
          message: 'This account is private. Follow this user to view their content.',
          isPrivate: true
        });
      }
    }

    next();
  } catch (error) {
    console.error('Privacy Content Access Error:', error);
    res.status(500).json({ message: 'Privacy enforcement check failed' });
  }
};

/**
 * Middleware to enforce Direct Messaging rules.
 * Public accounts: DMs allowed from any user.
 * Private accounts: DMs allowed ONLY if Mutual Follow exists (A follows B AND B follows A).
 */
const canDirectMessage = async (req, res, next) => {
  try {
    const currentUserId = req.user.id;
    const recipientId = (req.body && req.body.recipientId) || req.params.recipientId || req.params.id;

    if (!recipientId || !require('mongoose').Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ message: 'Valid Recipient ID is required' });
    }

    if (recipientId === currentUserId) {
      return next();
    }

    const [currentUser, recipient] = await Promise.all([
      User.findById(currentUserId).select('following followers'),
      User.findById(recipientId).select('isPrivate followers following')
    ]);

    if (!recipient) {
      return res.status(404).json({ message: 'Recipient user not found' });
    }

    if (recipient.isPrivate) {
      const currentFollowsRecipient = (currentUser.following || []).some(id => id && id.toString() === recipientId.toString());
      const recipientFollowsCurrent = (recipient.following || []).some(id => id && id.toString() === currentUserId.toString());

      if (!currentFollowsRecipient || !recipientFollowsCurrent) {
        return res.status(403).json({
          message: 'Mutual follow required to message this private account',
          requiresMutualFollow: true
        });
      }
    }

    next();
  } catch (error) {
    console.error('Privacy Direct Message Guard Error:', error);
    res.status(500).json({ message: 'Messaging access check failed' });
  }
};

/**
 * Middleware to enforce Location Sharing rules.
 * GPS tracking and live location requests ALWAYS require a Mutual Follow between users regardless of public/private status.
 */
const canShareLocation = async (req, res, next) => {
  try {
    const currentUserId = req.user.id;
    const targetUserId = req.params.targetUserId || req.params.id || req.body.targetUserId;

    if (!targetUserId || targetUserId === currentUserId) {
      return next();
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(currentUserId).select('following followers'),
      User.findById(targetUserId).select('following followers')
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: 'Target user not found' });
    }

    const currentFollowsTarget = (currentUser.following || []).some(id => id.toString() === targetUserId.toString());
    const targetFollowsCurrent = (targetUser.following || []).some(id => id.toString() === currentUserId.toString());

    if (!currentFollowsTarget || !targetFollowsCurrent) {
      return res.status(403).json({
        message: 'Mutual follow required for live GPS location tracking',
        requiresMutualFollow: true
      });
    }

    next();
  } catch (error) {
    console.error('Privacy Location Sharing Guard Error:', error);
    res.status(500).json({ message: 'Location sharing access check failed' });
  }
};

module.exports = {
  canAccessContent,
  canDirectMessage,
  canShareLocation
};
