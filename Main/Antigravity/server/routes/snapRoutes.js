const express = require('express');
const router = express.Router();
const { sendSnap, getActiveSnaps, viewSnap } = require('../controllers/snapController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/send', authMiddleware, upload.single('media'), sendSnap);
router.get('/active', authMiddleware, getActiveSnaps);
router.post('/:id/view', authMiddleware, viewSnap);

module.exports = router;
