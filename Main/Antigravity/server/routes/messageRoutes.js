const express = require('express');
const router = express.Router();
const { getConversations, getMessageThread, sendMessage } = require('../controllers/messageController');
const authMiddleware = require('../middleware/auth');

router.get('/conversations', authMiddleware, getConversations);
router.get('/:targetUserId', authMiddleware, getMessageThread);
router.post('/', authMiddleware, sendMessage);

module.exports = router;
