const express = require('express');
const router = express.Router();
const { getPosts, getReels, createPost, toggleLike, addComment, editPost, deletePost, deleteComment } = require('../controllers/postController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', getPosts);
router.get('/reels', getReels);
router.post('/', authMiddleware, upload.single('media'), createPost);
router.post('/:postId/like', authMiddleware, toggleLike);
router.post('/:postId/comment', authMiddleware, addComment);
router.put('/:id', authMiddleware, editPost);
router.delete('/:id', authMiddleware, deletePost);
router.delete('/:postId/comment/:commentId', authMiddleware, deleteComment);

module.exports = router;
