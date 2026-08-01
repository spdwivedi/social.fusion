const express = require('express');
const router = express.Router();
const { getConversations, getMessageThread, sendMessage, unsendMessage } = require('../controllers/messageController');
const authMiddleware = require('../middleware/auth');
const { canDirectMessage } = require('../middleware/privacyMiddleware');

router.get('/conversations', authMiddleware, getConversations);
router.get('/:recipientId', authMiddleware, canDirectMessage, getMessageThread);
router.post('/', authMiddleware, canDirectMessage, sendMessage);
router.delete('/:id', authMiddleware, unsendMessage);

module.exports = router;
