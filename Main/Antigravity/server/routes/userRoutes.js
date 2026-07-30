const express = require('express');
const router = express.Router();
const {
  searchUsers,
  getUserProfile,
  toggleFollow,
  removeFriend,
  addFriend,
  getFriends,
  getFriendRequests,
  acceptRequest,
  declineRequest,
  blockUser,
  unblockUser,
  getBlockedUsers,
  updateLocation
} = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');

router.get('/search', authMiddleware, searchUsers);
router.get('/profile/:userId', authMiddleware, getUserProfile);
router.post('/follow', authMiddleware, toggleFollow);
router.post('/remove-friend', authMiddleware, removeFriend);
router.post('/add-friend', authMiddleware, addFriend);
router.get('/friends', authMiddleware, getFriends);
router.get('/friend-requests', authMiddleware, getFriendRequests);
router.post('/accept-request', authMiddleware, acceptRequest);
router.post('/decline-request', authMiddleware, declineRequest);
router.post('/block-user', authMiddleware, blockUser);
router.post('/unblock-user', authMiddleware, unblockUser);
router.get('/blocked', authMiddleware, getBlockedUsers);
router.post('/location', authMiddleware, updateLocation);

module.exports = router;
