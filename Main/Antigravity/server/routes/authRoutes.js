const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  sendOTP,
  verifyOTP,
  resetPassword,
  updateProfile
} = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/register', register);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);
router.post('/reset-password', resetPassword);
router.put('/profile', authMiddleware, upload.single('avatar'), updateProfile);

module.exports = router;
