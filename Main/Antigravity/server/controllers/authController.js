const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { generateOTP, sendOTP } = require('../utils/otpService');
const { uploadToR2 } = require('../config/r2Storage');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_social_fusion_2026_x92';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const DEV_SECRET_KEY = process.env.DEV_SECRET_KEY || 'dev_portal_override_passcode_2026';

const formatUserProfile = (user) => ({
  _id: user._id,
  name: user.name || user.fullName || user.username,
  username: user.username,
  fullName: user.fullName || '',
  email: user.email,
  phoneNumber: user.phoneNumber || '',
  isPhoneVerified: Boolean(user.isPhoneVerified),
  isEmailVerified: Boolean(user.isEmailVerified),
  role: user.role || 'user',
  twoFactorEnabled: Boolean(user.twoFactorEnabled),
  avatarUrl: user.avatarUrl,
  bio: user.bio,
  status: user.status,
  lastSeen: user.lastSeen,
  lastActiveLocation: user.lastActiveLocation,
  locationUpdateMode: user.locationUpdateMode,
  currentLocation: user.currentLocation,
  friends: user.friends || [],
  pendingRequests: user.pendingRequests || []
});

const createAudit = async (userId, action, req, payloadData = {}) => {
  try {
    const ipAddress = req?.headers['x-forwarded-for'] || req?.socket?.remoteAddress || '127.0.0.1';
    const deviceInfo = req?.headers['user-agent'] || 'Unknown Device';
    await AuditLog.create({
      userId,
      action,
      ipAddress,
      deviceInfo,
      payloadData,
      eventType: 'auth_event'
    });
  } catch (err) {
    console.error('Failed to write AuditLog:', err);
  }
};

const register = async (req, res) => {
  try {
    const { name, username, fullName, email, password, phoneNumber, role, devSecretPasscode } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    const cleanUsername = username.toLowerCase().trim();
    const cleanEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email or username already exists' });
    }

    let assignedRole = 'user';
    if (devSecretPasscode && devSecretPasscode === DEV_SECRET_KEY) {
      assignedRole = 'developer';
    } else if (role && ['user', 'admin', 'creator'].includes(role)) {
      assignedRole = role;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = new User({
      name: name || fullName || cleanUsername,
      username: cleanUsername,
      fullName: fullName || name || '',
      email: cleanEmail,
      phoneNumber: phoneNumber || '',
      passwordHash,
      role: assignedRole,
      status: 'offline',
      lastSeen: new Date()
    });

    await newUser.save();
    await createAudit(newUser._id, 'USER_REGISTER', req, { role: assignedRole, email: cleanEmail });

    const token = jwt.sign({ id: newUser._id, username: newUser.username, role: newUser.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.status(201).json({ token, user: formatUserProfile(newUser) });
  } catch (error) {
    console.error('Register Error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email/Username/Phone and password are required' });
    }

    const searchTarget = identifier.trim().toLowerCase();
    const user = await User.findOne({
      $or: [
        { email: searchTarget },
        { username: searchTarget },
        { phoneNumber: identifier.trim() }
      ]
    });

    if (!user) {
      await createAudit(null, 'LOGIN_FAILED', req, { target: identifier, reason: 'User not found' });
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      await createAudit(user._id, 'LOGIN_FAILED', req, { reason: 'Password mismatch' });
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // STAGE 2: 2FA Login Enforcement
    if (user.twoFactorEnabled) {
      const otp = generateOTP();
      user.otpCode = otp;
      user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();

      const deliveryTarget = user.email || user.phoneNumber;
      await sendOTP(deliveryTarget, otp);
      await createAudit(user._id, '2FA_OTP_SENT', req, { target: deliveryTarget });

      return res.json({
        requires2FA: true,
        userId: user._id,
        target: deliveryTarget,
        message: '2FA authentication required. An OTP has been sent to your registered contact method.'
      });
    }

    await createAudit(user._id, 'LOGIN_ATTEMPT', req, { role: user.role, status: 'SUCCESS' });

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.json({ token, user: formatUserProfile(user) });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

const verify2FA = async (req, res) => {
  try {
    const { userId, otp } = req.body;

    if (!userId || !otp) {
      return res.status(400).json({ message: 'User ID and OTP code are required' });
    }

    const user = await User.findById(userId);
    if (!user || !user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired 2FA OTP request' });
    }

    if (new Date() > user.otpExpiresAt) {
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      return res.status(400).json({ message: 'OTP code has expired. Please log in again.' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP code' });
    }

    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    await createAudit(user._id, '2FA_VERIFIED', req, { role: user.role });

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.json({ token, user: formatUserProfile(user) });
  } catch (error) {
    console.error('Verify2FA Error:', error);
    res.status(500).json({ message: '2FA verification failed' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash -otpCode -otpExpiresAt');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(formatUserProfile(user));
  } catch (error) {
    console.error('GetMe Error:', error);
    res.status(500).json({ message: 'Server error fetching user profile' });
  }
};

const sendOTPController = async (req, res) => {
  try {
    const { target } = req.body;

    if (!target) {
      return res.status(400).json({ message: 'Email, username, or phone number is required' });
    }

    const searchTarget = target.trim().toLowerCase();
    const user = await User.findOne({
      $or: [
        { email: searchTarget },
        { username: searchTarget },
        { phoneNumber: target.trim() }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'No account found matching the provided target' });
    }

    const otp = generateOTP();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const deliveryTarget = user.email || user.phoneNumber;
    await sendOTP(deliveryTarget, otp);

    await createAudit(user._id, 'SEND_OTP', req, { target: deliveryTarget });

    res.json({ message: 'OTP sent successfully! Check your email/phone or server console.' });
  } catch (error) {
    console.error('SendOTP Error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

const verifyOTPController = async (req, res) => {
  try {
    const { target, otp } = req.body;

    if (!target || !otp) {
      return res.status(400).json({ message: 'Target and OTP code are required' });
    }

    const searchTarget = target.trim().toLowerCase();
    const user = await User.findOne({
      $or: [
        { email: searchTarget },
        { username: searchTarget },
        { phoneNumber: target.trim() }
      ]
    });

    if (!user || !user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired OTP code' });
    }

    if (new Date() > user.otpExpiresAt) {
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      return res.status(400).json({ message: 'OTP code has expired. Please request a new one.' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP code' });
    }

    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    await createAudit(user._id, 'VERIFY_OTP_LOGIN', req);

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.json({ token, user: formatUserProfile(user) });
  } catch (error) {
    console.error('VerifyOTP Error:', error);
    res.status(500).json({ message: 'OTP verification failed' });
  }
};

// STAGE 2: Forgot Password Flow Endpoints
const forgotPasswordRequest = async (req, res) => {
  try {
    const { target } = req.body;
    if (!target) {
      return res.status(400).json({ message: 'Email or phone number is required' });
    }

    const searchTarget = target.trim().toLowerCase();
    const user = await User.findOne({
      $or: [
        { email: searchTarget },
        { username: searchTarget },
        { phoneNumber: target.trim() }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'No account registered with this email or phone number' });
    }

    const otp = generateOTP();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const deliveryTarget = user.email || user.phoneNumber;
    await sendOTP(deliveryTarget, otp);

    await createAudit(user._id, 'FORGOT_PASSWORD_REQUEST', req, { target: deliveryTarget });

    res.json({ message: `OTP sent to ${deliveryTarget}. Please verify to reset your password.` });
  } catch (error) {
    console.error('ForgotPasswordRequest Error:', error);
    res.status(500).json({ message: 'Failed to process forgot password request' });
  }
};

const forgotPasswordVerify = async (req, res) => {
  try {
    const { target, otp, newPassword } = req.body;

    if (!target || !otp || !newPassword) {
      return res.status(400).json({ message: 'Target, OTP code, and new password are required' });
    }

    const searchTarget = target.trim().toLowerCase();
    const user = await User.findOne({
      $or: [
        { email: searchTarget },
        { username: searchTarget },
        { phoneNumber: target.trim() }
      ]
    });

    if (!user || !user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired OTP code' });
    }

    if (new Date() > user.otpExpiresAt) {
      return res.status(400).json({ message: 'OTP code has expired' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP code' });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    await createAudit(user._id, 'FORGOT_PASSWORD_RESET_SUCCESS', req);

    res.json({ message: 'Password reset successfully! You can now sign in with your new password.' });
  } catch (error) {
    console.error('ForgotPasswordVerify Error:', error);
    res.status(500).json({ message: 'Password reset failed' });
  }
};

// STAGE 2: Contact Method Linking Verification (Settings)
const requestContactVerification = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, value } = req.body; // type: 'email' | 'phone'

    if (!type || !value) {
      return res.status(400).json({ message: 'Contact type and value are required' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const cleanValue = value.trim();
    if (type === 'email') {
      const exists = await User.findOne({ email: cleanValue.toLowerCase(), _id: { $ne: userId } });
      if (exists) return res.status(400).json({ message: 'Email is already associated with another account' });
      user.pendingEmail = cleanValue.toLowerCase();
    } else {
      const exists = await User.findOne({ phoneNumber: cleanValue, _id: { $ne: userId } });
      if (exists) return res.status(400).json({ message: 'Phone number is already associated with another account' });
      user.pendingPhone = cleanValue;
    }

    const otp = generateOTP();
    user.otpCode = otp;
    user.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendOTP(cleanValue, otp);
    await createAudit(user._id, 'CONTACT_VERIFY_REQUEST', req, { type, value: cleanValue });

    res.json({ message: `OTP sent to ${cleanValue}. Enter the OTP code to link this contact method.` });
  } catch (error) {
    console.error('RequestContactVerification Error:', error);
    res.status(500).json({ message: 'Failed to request contact verification' });
  }
};

const confirmContactVerification = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, otp } = req.body;

    const user = await User.findById(userId);
    if (!user || !user.otpCode || !user.otpExpiresAt) {
      return res.status(400).json({ message: 'Invalid or expired verification request' });
    }

    if (new Date() > user.otpExpiresAt) {
      user.otpCode = undefined;
      user.otpExpiresAt = undefined;
      await user.save();
      return res.status(400).json({ message: 'OTP code expired' });
    }

    if (user.otpCode !== otp) {
      return res.status(400).json({ message: 'Incorrect OTP code' });
    }

    if (type === 'email' && user.pendingEmail) {
      user.email = user.pendingEmail;
      user.isEmailVerified = true;
      user.pendingEmail = undefined;
    } else if (type === 'phone' && user.pendingPhone) {
      user.phoneNumber = user.pendingPhone;
      user.isPhoneVerified = true;
      user.pendingPhone = undefined;
    } else {
      return res.status(400).json({ message: 'No pending contact update found' });
    }

    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    await user.save();

    await createAudit(user._id, 'CONTACT_VERIFIED_UPDATED', req, { type });

    res.json({ message: `Contact ${type} updated and verified successfully!`, user: formatUserProfile(user) });
  } catch (error) {
    console.error('ConfirmContactVerification Error:', error);
    res.status(500).json({ message: 'Failed to confirm contact verification' });
  }
};

const toggle2FA = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    user.twoFactorEnabled = !user.twoFactorEnabled;
    await user.save();

    await createAudit(user._id, 'TOGGLE_2FA', req, { enabled: user.twoFactorEnabled });

    res.json({
      message: `2FA ${user.twoFactorEnabled ? 'enabled' : 'disabled'} successfully`,
      twoFactorEnabled: user.twoFactorEnabled,
      user: formatUserProfile(user)
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to toggle 2FA' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, username, fullName, bio, locationUpdateMode, avatarUrl } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (username && username.toLowerCase() !== user.username) {
      const cleanUsername = username.toLowerCase().trim();
      const exists = await User.findOne({ username: cleanUsername, _id: { $ne: userId } });
      if (exists) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
      user.username = cleanUsername;
    }

    if (name !== undefined) user.name = name;
    if (fullName !== undefined) user.fullName = fullName;
    if (bio !== undefined) user.bio = bio;
    if (locationUpdateMode) user.locationUpdateMode = locationUpdateMode;

    if (req.file) {
      const uploadedUrl = await uploadToR2(req.file.buffer, req.file.mimetype, 'avatars');
      user.avatarUrl = uploadedUrl;
    } else if (avatarUrl) {
      user.avatarUrl = avatarUrl;
    }

    await user.save();
    await createAudit(user._id, 'PROFILE_UPDATE', req, { username: user.username, bio: user.bio });

    res.json({ message: 'Profile updated successfully', user: formatUserProfile(user) });
  } catch (error) {
    console.error('UpdateProfile Error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

module.exports = {
  register,
  login,
  verify2FA,
  getMe,
  sendOTP: sendOTPController,
  verifyOTP: verifyOTPController,
  resetPassword: forgotPasswordVerify,
  forgotPasswordRequest,
  forgotPasswordVerify,
  requestContactVerification,
  confirmContactVerification,
  toggle2FA,
  updateProfile
};
