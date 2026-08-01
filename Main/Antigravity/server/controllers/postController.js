const Post = require('../models/Post');
const User = require('../models/User');
const { uploadToR2 } = require('../config/r2Storage');

const getPosts = async (req, res) => {
  try {
    const currentUserId = req.user ? req.user.id : null;

    const posts = await Post.find()
      .populate('authorId', 'username fullName avatarUrl role isPrivate followers')
      .populate('comments.userId', 'username avatarUrl')
      .sort({ createdAt: -1 })
      .limit(50);

    const visiblePosts = posts.filter(p => {
      if (!p.authorId) return false;
      if (!p.authorId.isPrivate) return true;
      if (!currentUserId) return false;
      if (p.authorId._id.toString() === currentUserId.toString()) return true;
      return (p.authorId.followers || []).some(id => id.toString() === currentUserId.toString());
    });

    res.json(visiblePosts);
  } catch (error) {
    console.error('Get Posts Error:', error);
    res.status(500).json({ message: 'Failed to fetch posts' });
  }
};

const getReels = async (req, res) => {
  try {
    const currentUserId = req.user ? req.user.id : null;

    const reels = await Post.find({
      $or: [
        { isReel: true },
        { embedUrl: { $ne: '' } },
        { mediaUrls: { $exists: true, $not: { $size: 0 } } }
      ]
    })
      .populate('authorId', 'username fullName avatarUrl role isPrivate followers')
      .populate('comments.userId', 'username avatarUrl')
      .sort({ createdAt: -1 })
      .limit(50);

    const visibleReels = reels.filter(r => {
      if (!r.authorId) return false;
      if (!r.authorId.isPrivate) return true;
      if (!currentUserId) return false;
      if (r.authorId._id.toString() === currentUserId.toString()) return true;
      return (r.authorId.followers || []).some(id => id.toString() === currentUserId.toString());
    });

    res.json(visibleReels);
  } catch (error) {
    console.error('Get Reels Error:', error);
    res.status(500).json({ message: 'Failed to fetch reels' });
  }
};

const createPost = async (req, res) => {
  try {
    const authorId = req.user.id;
    const { content, mediaUrl, embedUrl, isReel } = req.body;

    let mediaUrls = [];
    if (req.file) {
      const uploadedUrl = await uploadToR2(req.file.buffer, req.file.mimetype, 'posts');
      mediaUrls.push(uploadedUrl);
    } else if (mediaUrl) {
      mediaUrls.push(mediaUrl);
    }

    if (!content && mediaUrls.length === 0 && !embedUrl) {
      return res.status(400).json({ message: 'Post content, media, or embed URL is required' });
    }

    const newPost = await Post.create({
      authorId,
      content: content || 'Shared a video clip 🔥',
      mediaUrls,
      embedUrl: embedUrl || '',
      isReel: isReel === 'true' || isReel === true,
      likes: [],
      comments: []
    });

    const populatedPost = await Post.findById(newPost._id).populate('authorId', 'username fullName avatarUrl role');

    res.status(201).json(populatedPost);
  } catch (error) {
    console.error('Create Post Error:', error);
    res.status(500).json({ message: 'Failed to create post' });
  }
};

const toggleLike = async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId } = req.params;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const index = post.likes.indexOf(userId);
    if (index === -1) {
      post.likes.push(userId);
    } else {
      post.likes.splice(index, 1);
    }

    await post.save();
    res.json({ postId, likes: post.likes, isLiked: index === -1 });
  } catch (error) {
    console.error('Toggle Like Error:', error);
    res.status(500).json({ message: 'Failed to toggle like' });
  }
};

const addComment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { postId } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({
      userId,
      text: text.trim(),
      createdAt: new Date()
    });

    await post.save();

    const updatedPost = await Post.findById(postId)
      .populate('authorId', 'username fullName avatarUrl role')
      .populate('comments.userId', 'username avatarUrl');

    res.json(updatedPost);
  } catch (error) {
    console.error('Add Comment Error:', error);
    res.status(500).json({ message: 'Failed to add comment' });
  }
};

module.exports = {
  getPosts,
  getReels,
  createPost,
  toggleLike,
  addComment
};
