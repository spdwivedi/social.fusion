const User = require('../models/User');
const Post = require('../models/Post');
const AuditLog = require('../models/AuditLog');

const generateOTP = () => Math.floor(100000 + Math.log2(Math.pow(2, 29)) * Math.random() * 900000).toString().substring(0, 6);
const { sendOTP, sendPhoneOTP } = require('../services/otpService');

const formatUserProfile = (user) => ({
  _id: user._id,
  name: user.name || user.fullName || user.username,
  username: user.username,
  fullName: user.fullName || '',
  email: user.email || '',
  phoneNumber: user.phoneNumber || '',
  isEmailVerified: user.isEmailVerified || false,
  isPhoneVerified: user.isPhoneVerified || false,
  role: user.role || 'user',
  avatarUrl: user.avatarUrl,
  bio: user.bio,
  status: user.status,
  twoFactorEnabled: user.twoFactorEnabled || false,
  locationUpdateMode: user.locationUpdateMode || '5min',
  isPrivate: user.isPrivate || false,
  friends: user.friends || [],
  following: user.following || [],
  followers: user.followers || []
});

const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) {
      return res.json([]);
    }

    const regex = new RegExp(q.trim(), 'i');
    const currentUserId = req.user.id;
    const currentUser = await User.findById(currentUserId).select('following followers');

    const users = await User.find({
      _id: { $ne: currentUserId },
      $or: [
        { username: regex },
        { fullName: regex },
        { email: regex },
        { phoneNumber: regex }
      ]
    })
      .select('username fullName email phoneNumber avatarUrl bio status role lastSeen followers following isPrivate')
      .limit(20);

    const formatted = users.map(u => {
      const isFollowing = (currentUser?.following || []).some(id => id.toString() === u._id.toString());
      const isFollowedBy = (u.following || []).some(id => id.toString() === currentUserId.toString());
      const isMutual = isFollowing && isFollowedBy;
      return {
        _id: u._id,
        username: u.username,
        name: u.fullName || u.username,
        email: u.email,
        phoneNumber: u.phoneNumber,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        status: u.status,
        role: u.role,
        lastSeen: u.lastSeen,
        isPrivate: u.isPrivate || false,
        isFollowing,
        isFollowedBy,
        isMutual
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error('Search Users Error:', error);
    res.status(500).json({ message: 'Failed to search users' });
  }
};

const getUserProfile = async (req, res) => {
  try {
    const { userId: targetUserId } = req.params;
    const currentUserId = req.user ? req.user.id : null;

    const targetUser = await User.findById(targetUserId).select(
      '-passwordHash -otpCode -otpExpiresAt'
    );

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Fetch target user's posts
    const posts = await Post.find({ authorId: targetUserId })
      .sort({ createdAt: -1 })
      .populate('authorId', 'username avatarUrl role');

    let isFriend = false;
    let isFollowing = false;
    let hasPendingRequest = false;

    if (currentUserId) {
      isFriend = targetUser.friends.some((id) => id.toString() === currentUserId);
      isFollowing = (targetUser.followers || []).some((id) => id.toString() === currentUserId);
      hasPendingRequest = (targetUser.friendRequests || []).some(
        (r) => r.sender.toString() === currentUserId && r.status === 'pending'
      );
    }

    res.json({
      user: {
        _id: targetUser._id,
        username: targetUser.username,
        fullName: targetUser.fullName,
        email: targetUser.email,
        avatarUrl: targetUser.avatarUrl,
        bio: targetUser.bio,
        role: targetUser.role,
        status: targetUser.status,
        lastSeen: targetUser.lastSeen,
        isPrivate: targetUser.isPrivate || false,
        friendsCount: targetUser.friends.length,
        followersCount: (targetUser.followers || []).length,
        followingCount: (targetUser.following || []).length,
        postsCount: posts.length
      },
      isFriend,
      isFollowing,
      hasPendingRequest,
      posts
    });
  } catch (error) {
    console.error('Get User Profile Error:', error);
    res.status(500).json({ message: 'Failed to fetch user profile' });
  }
};

const toggleFollow = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { targetId } = req.body;

    if (currentUserId === targetId) {
      return res.status(400).json({ message: 'Cannot follow yourself' });
    }

    const currentUser = await User.findById(currentUserId);
    const targetUser = await User.findById(targetId);

    if (!currentUser || !targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const index = targetUser.followers.indexOf(currentUserId);
    let isFollowing = false;

    if (index === -1) {
      targetUser.followers.push(currentUserId);
      currentUser.following.push(targetId);
      isFollowing = true;
    } else {
      targetUser.followers.splice(index, 1);
      const followingIndex = currentUser.following.indexOf(targetId);
      if (followingIndex !== -1) currentUser.following.splice(followingIndex, 1);
    }

    await targetUser.save();
    await currentUser.save();

    res.json({
      message: isFollowing ? 'Followed user successfully' : 'Unfollowed user',
      isFollowing,
      followersCount: targetUser.followers.length
    });
  } catch (error) {
    console.error('Toggle Follow Error:', error);
    res.status(500).json({ message: 'Failed to toggle follow' });
  }
};

const removeFriend = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { friendId } = req.body;

    const user = await User.findById(currentUserId);
    const friendUser = await User.findById(friendId);

    if (!user || !friendUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.friends = user.friends.filter((id) => id.toString() !== friendId);
    friendUser.friends = friendUser.friends.filter((id) => id.toString() !== currentUserId);

    await user.save();
    await friendUser.save();

    res.json({ message: 'Friend removed successfully' });
  } catch (error) {
    console.error('Remove Friend Error:', error);
    res.status(500).json({ message: 'Failed to remove friend' });
  }
};

const addFriend = async (req, res) => {
  try {
    const userId = req.user.id;
    const { friendId } = req.body;

    if (!friendId || friendId === userId) {
      return res.status(400).json({ message: 'Invalid friend ID' });
    }

    const user = await User.findById(userId);
    const targetUser = await User.findById(friendId);

    if (!user || !targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.blockedUsers.includes(friendId) || targetUser.blockedUsers.includes(userId)) {
      return res.status(400).json({ message: 'Cannot add this user' });
    }

    if (user.friends.includes(friendId)) {
      return res.status(400).json({ message: 'Already friends' });
    }

    const existingReqFromTarget = user.friendRequests.find(
      (r) => r.sender.toString() === friendId && r.status === 'pending'
    );

    if (existingReqFromTarget) {
      user.friendRequests = user.friendRequests.filter((r) => r.sender.toString() !== friendId);
      user.friends.push(friendId);
      targetUser.friends.push(userId);

      await user.save();
      await targetUser.save();

      return res.json({ message: 'Friend request accepted!', status: 'friends' });
    }

    const existingReq = targetUser.friendRequests.find(
      (r) => r.sender.toString() === userId && r.status === 'pending'
    );

    if (!existingReq) {
      targetUser.friendRequests.push({ sender: userId, status: 'pending' });
      await targetUser.save();

      await AuditLog.create({
        eventType: 'auth_event',
        userId,
        targetId: friendId,
        payload: { action: 'friend_request_sent' }
      });
    }

    res.json({ message: 'Friend request sent successfully!', status: 'pending' });
  } catch (error) {
    console.error('Add Friend Error:', error);
    res.status(500).json({ message: 'Failed to send friend request' });
  }
};

const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate(
      'friends',
      'username fullName avatarUrl status lastSeen bio locationUpdateMode email'
    );
    res.json(user ? user.friends : []);
  } catch (error) {
    console.error('Get Friends Error:', error);
    res.status(500).json({ message: 'Failed to fetch friends' });
  }
};

const getFriendRequests = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate(
      'friendRequests.sender',
      'username fullName avatarUrl status email'
    );
    const pending = user ? user.friendRequests.filter((r) => r.status === 'pending') : [];
    res.json(pending);
  } catch (error) {
    console.error('Get Friend Requests Error:', error);
    res.status(500).json({ message: 'Failed to fetch friend requests' });
  }
};

const acceptRequest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { senderId } = req.body;

    const user = await User.findById(userId);
    const senderUser = await User.findById(senderId);

    if (!user || !senderUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.friendRequests = user.friendRequests.filter((r) => r.sender.toString() !== senderId);

    if (!user.friends.includes(senderId)) user.friends.push(senderId);
    if (!senderUser.friends.includes(userId)) senderUser.friends.push(userId);

    await user.save();
    await senderUser.save();

    await AuditLog.create({
      eventType: 'auth_event',
      userId,
      targetId: senderId,
      payload: { action: 'friend_request_accepted' }
    });

    res.json({ message: 'Friend request accepted!' });
  } catch (error) {
    console.error('Accept Request Error:', error);
    res.status(500).json({ message: 'Failed to accept friend request' });
  }
};

const declineRequest = async (req, res) => {
  try {
    const userId = req.user.id;
    const { senderId } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.friendRequests = user.friendRequests.filter((r) => r.sender.toString() !== senderId);
    await user.save();

    res.json({ message: 'Friend request declined' });
  } catch (error) {
    console.error('Decline Request Error:', error);
    res.status(500).json({ message: 'Failed to decline request' });
  }
};

const blockUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const { targetId } = req.body;

    const user = await User.findById(userId);
    const targetUser = await User.findById(targetId);

    if (!user || !targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.friends = user.friends.filter((id) => id.toString() !== targetId);
    targetUser.friends = targetUser.friends.filter((id) => id.toString() !== userId);

    if (!user.blockedUsers.includes(targetId)) {
      user.blockedUsers.push(targetId);
    }

    await user.save();
    await targetUser.save();

    await AuditLog.create({
      eventType: 'auth_event',
      userId,
      targetId,
      payload: { action: 'user_blocked' }
    });

    res.json({ message: 'User blocked successfully' });
  } catch (error) {
    console.error('Block User Error:', error);
    res.status(500).json({ message: 'Failed to block user' });
  }
};

const unblockUser = async (req, res) => {
  try {
    const userId = req.user.id;
    const { targetId } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.blockedUsers = user.blockedUsers.filter((id) => id.toString() !== targetId);
    await user.save();

    res.json({ message: 'User unblocked successfully' });
  } catch (error) {
    console.error('Unblock User Error:', error);
    res.status(500).json({ message: 'Failed to unblock user' });
  }
};

const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate(
      'blockedUsers',
      'username fullName avatarUrl email'
    );
    res.json(user ? user.blockedUsers : []);
  } catch (error) {
    console.error('Get Blocked Users Error:', error);
    res.status(500).json({ message: 'Failed to fetch blocked users' });
  }
};

const updateLocation = async (req, res) => {
  try {
    const userId = req.user.id;
    const { coordinates } = req.body;

    if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) {
      return res.status(400).json({ message: 'Coordinates [lng, lat] required' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.currentLocation = {
      type: 'Point',
      coordinates
    };
    await user.save();

    await AuditLog.create({
      eventType: 'location_ping',
      action: 'LOCATION_PING',
      userId,
      payload: { coordinates }
    });

    res.json({ message: 'Location updated successfully', currentLocation: user.currentLocation });
  } catch (err) {
    console.error('Update Location Error:', err);
    res.status(500).json({ message: 'Failed to update location' });
  }
};

const followUser = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const targetId = req.params.id || req.body.targetId;

    if (!targetId || currentUserId === targetId.toString()) {
      return res.status(400).json({ message: 'Invalid target user ID' });
    }

    const currentUser = await User.findById(currentUserId);
    const targetUser = await User.findById(targetId);

    if (!currentUser || !targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!targetUser.followers.includes(currentUserId)) {
      targetUser.followers.push(currentUserId);
    }
    if (!currentUser.following.includes(targetId)) {
      currentUser.following.push(targetId);
    }

    await targetUser.save();
    await currentUser.save();

    res.json({
      success: true,
      message: `You are now following ${targetUser.username}`,
      isFollowing: true,
      followersCount: targetUser.followers.length
    });
  } catch (error) {
    console.error('Follow User Error:', error);
    res.status(500).json({ message: 'Failed to follow user' });
  }
};

const unfollowUser = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const targetId = req.params.id || req.body.targetId;

    if (!targetId || currentUserId === targetId.toString()) {
      return res.status(400).json({ message: 'Invalid target user ID' });
    }

    const currentUser = await User.findById(currentUserId);
    const targetUser = await User.findById(targetId);

    if (!currentUser || !targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    targetUser.followers = targetUser.followers.filter(id => id.toString() !== currentUserId.toString());
    currentUser.following = currentUser.following.filter(id => id.toString() !== targetId.toString());

    await targetUser.save();
    await currentUser.save();

    res.json({
      success: true,
      message: `Unfollowed ${targetUser.username}`,
      isFollowing: false,
      followersCount: targetUser.followers.length
    });
  } catch (error) {
    console.error('Unfollow User Error:', error);
    res.status(500).json({ message: 'Failed to unfollow user' });
  }
};

const requestLinkContact = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, value } = req.body;

    if (!type || !value || !value.trim()) {
      return res.status(400).json({ message: 'Contact type (email or phone) and value are required' });
    }

    const cleanValue = value.trim();
    const isEmail = type === 'email';

    // Check duplicate
    const existing = await User.findOne({
      [isEmail ? 'email' : 'phoneNumber']: isEmail ? cleanValue.toLowerCase() : cleanValue,
      _id: { $ne: userId }
    });

    if (existing) {
      return res.status(400).json({ message: `${isEmail ? 'Email address' : 'Phone number'} is already registered to another account` });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const otp = generateOTP();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    if (isEmail) {
      await sendOTP(cleanValue, otp);
    } else {
      await sendPhoneOTP(cleanValue, otp);
    }

    res.json({
      success: true,
      requiresOTP: true,
      devOTP: otp,
      message: `6-digit verification code sent to ${cleanValue}`
    });
  } catch (err) {
    console.error('Request Link Contact Error:', err);
    res.status(500).json({ message: 'Failed to send contact verification code' });
  }
};

const verifyLinkContact = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, value, otp } = req.body;

    if (!type || !value || !otp) {
      return res.status(400).json({ message: 'Type, value, and OTP code are required' });
    }

    const user = await User.findById(userId);
    if (!user || !user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired OTP code' });
    }

    if (new Date() > user.otpExpiresAt) {
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      return res.status(400).json({ message: 'OTP code has expired' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP code' });
    }

    user.otpCode = undefined;
    user.otpExpiresAt = undefined;

    const cleanValue = value.trim();
    if (type === 'email') {
      user.email = cleanValue.toLowerCase();
      user.isEmailVerified = true;
    } else {
      user.phoneNumber = cleanValue;
      user.isPhoneVerified = true;
    }

    await user.save();
    await AuditLog.create({
      eventType: 'auth_event',
      userId: user._id,
      payload: { action: 'contact_linked', type, value: cleanValue }
    });

    res.json({
      success: true,
      message: `New ${type === 'email' ? 'email' : 'phone number'} linked and verified successfully!`,
      user: formatUserProfile(user)
    });
  } catch (err) {
    console.error('Verify Link Contact Error:', err);
    res.status(500).json({ message: 'Failed to verify contact method' });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Cascading deletion
    const Message = require('../models/Message');
    const Post = require('../models/Post');
    const AuditLog = require('../models/AuditLog');

    // Delete Messages (sent or received)
    await Message.deleteMany({
      $or: [{ senderId: userId }, { recipientId: userId }]
    });

    // Delete Posts & Reels authored by user
    await Post.deleteMany({ authorId: userId });

    // Remove User's Comments from all other posts
    await Post.updateMany(
      {},
      { $pull: { comments: { userId: userId } } }
    );

    // Remove User's Likes from all posts
    await Post.updateMany(
      {},
      { $pull: { likes: userId } }
    );

    // Remove User from Friends, Followers, Following arrays of other users
    await User.updateMany(
      {},
      {
        $pull: {
          friends: userId,
          followers: userId,
          following: userId,
          blockedUsers: userId
        }
      }
    );

    // Delete Audit Logs
    await AuditLog.deleteMany({ userId: userId });

    // Finally delete the user account
    await User.findByIdAndDelete(userId);

    res.status(200).json({ message: 'Account and all associated data successfully deleted.' });
  } catch (error) {
    console.error('Delete Account Error:', error);
    res.status(500).json({ message: 'Failed to delete account' });
  }
};

module.exports = {
  searchUsers,
  getUserProfile,
  toggleFollow,
  followUser,
  unfollowUser,
  removeFriend,
  addFriend,
  getFriends,
  getFriendRequests,
  acceptRequest,
  declineRequest,
  blockUser,
  unblockUser,
  getBlockedUsers,
  updateLocation,
  requestLinkContact,
  verifyLinkContact,
  deleteAccount
};
