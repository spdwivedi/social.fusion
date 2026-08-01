const express = require('express');
const router = express.Router();
const {
  register,
  login,
  verify2FA,
  getMe,
  sendOTP,
  verifyOTP,
  resetPassword,
  forgotPasswordRequest,
  forgotPasswordVerify,
  requestContactVerification,
  confirmContactVerification,
  toggle2FA,
  updateProfile,
  getSupremeCount,
  upgradeSupreme
} = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/register', register);
router.post('/login', login);
router.post('/verify-2fa', verify2FA);
router.get('/me', authMiddleware, getMe);

router.get('/supreme-count', getSupremeCount);
router.post('/upgrade-supreme', authMiddleware, upgradeSupreme);

router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);

// Forgot Password Flow
router.post('/forgot-password/request', forgotPasswordRequest);
router.post('/forgot-password/verify', forgotPasswordVerify);
router.post('/reset-password', resetPassword);

// Contact Verification & 2FA Settings
router.post('/verify-contact/request', authMiddleware, requestContactVerification);
router.post('/verify-contact/confirm', authMiddleware, confirmContactVerification);
router.post('/toggle-2fa', authMiddleware, toggle2FA);

router.put('/profile', authMiddleware, upload.single('avatar'), updateProfile);

module.exports = router;
