const express = require('express');
const router = express.Router();
const { getPosts, createPost, toggleLike, addComment } = require('../controllers/postController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', getPosts);
router.post('/', authMiddleware, upload.single('media'), createPost);
router.post('/:postId/like', authMiddleware, toggleLike);
router.post('/:postId/comment', authMiddleware, addComment);

module.exports = router;
