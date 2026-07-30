const User = require('../models/User');
const Post = require('../models/Post');
const AuditLog = require('../models/AuditLog');

const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) {
      return res.json([]);
    }

    const regex = new RegExp(q.trim(), 'i');
    const currentUserId = req.user.id;

    const users = await User.find({
      _id: { $ne: currentUserId },
      $or: [
        { username: regex },
        { fullName: regex },
        { email: regex },
        { phoneNumber: regex }
      ]
    })
      .select('username fullName email phoneNumber avatarUrl bio status role lastSeen')
      .limit(20);

    res.json(users);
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
      userId,
      payload: { coordinates }
    });

    res.json({ message: 'Location updated successfully', currentLocation: user.currentLocation });
  } catch (err) {
    console.error('Update Location Error:', err);
    res.status(500).json({ message: 'Failed to update location' });
  }
};

module.exports = {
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
};
