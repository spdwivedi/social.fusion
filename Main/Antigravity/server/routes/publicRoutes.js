const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const User = require('../models/User');

// GET /api/public/explore
// Accessible without JWT auth for guest mode
router.get('/explore', async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('authorId', 'username fullName avatarUrl role')
      .sort({ createdAt: -1 })
      .limit(10);

    const creators = await User.find({ role: { $in: ['creator', 'developer', 'admin'] } })
      .select('username fullName avatarUrl bio role status')
      .limit(6);

    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();

    res.json({
      explorePosts: posts,
      featuredCreators: creators,
      stats: {
        totalUsers,
        totalPosts,
        platformStatus: 'Operational',
        database: 'OCI MongoDB Cluster'
      }
    });
  } catch (error) {
    console.error('Explore Route Error:', error);
    res.status(500).json({ message: 'Failed to load guest explore feed' });
  }
});

module.exports = router;
