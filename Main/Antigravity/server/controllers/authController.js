const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { sendOTPEmail } = require('../utils/mailer');
const { uploadToR2 } = require('../config/r2Storage');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_social_fusion_2026_x92';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const DEV_SECRET_KEY = process.env.DEV_SECRET_KEY || 'dev_portal_override_passcode_2026';

const formatUserProfile = (user) => ({
  _id: user._id,
  username: user.username,
  fullName: user.fullName || '',
  email: user.email,
  phoneNumber: user.phoneNumber || '',
  role: user.role || 'user',
  avatarUrl: user.avatarUrl,
  bio: user.bio,
  status: user.status,
  lastSeen: user.lastSeen,
  locationUpdateMode: user.locationUpdateMode,
  currentLocation: user.currentLocation,
  friends: user.friends || [],
  pendingRequests: user.pendingRequests || []
});

const register = async (req, res) => {
  try {
    const { username, fullName, email, password, phoneNumber, role, devSecretPasscode } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    const existingUser = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email or username already exists' });
    }

    let assignedRole = 'user';
    if (devSecretPasscode && devSecretPasscode === DEV_SECRET_KEY) {
      assignedRole = 'developer';
    } else if (role && ['user', 'creator'].includes(role)) {
      assignedRole = role;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = new User({
      username,
      fullName: fullName || '',
      email: email.toLowerCase(),
      phoneNumber: phoneNumber || '',
      passwordHash,
      role: assignedRole,
      status: 'offline',
      lastSeen: new Date()
    });

    await newUser.save();

    await AuditLog.create({
      eventType: 'auth_event',
      userId: newUser._id,
      payload: { action: 'user_register', role: assignedRole, email: newUser.email }
    });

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
      return res.status(400).json({ message: 'Email/Username and password are required' });
    }

    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier },
        { phoneNumber: identifier }
      ]
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    await AuditLog.create({
      eventType: 'auth_event',
      userId: user._id,
      payload: { action: 'user_login_password', role: user.role }
    });

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.json({ token, user: formatUserProfile(user) });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Server error during login' });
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

const sendOTP = async (req, res) => {
  try {
    const { target } = req.body;

    if (!target) {
      return res.status(400).json({ message: 'Email, username, or phone number is required' });
    }

    const user = await User.findOne({
      $or: [
        { email: target.toLowerCase() },
        { username: target },
        { phoneNumber: target }
      ]
    });

    if (!user) {
      return res.status(404).json({ message: 'No account found matching the provided target' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    user.otpCode = otp;
    user.otpExpiresAt = expiresAt;
    await user.save();

    await sendOTPEmail(user.email, otp);

    await AuditLog.create({
      eventType: 'auth_event',
      userId: user._id,
      payload: { action: 'send_otp', target: user.email }
    });

    res.json({ message: 'OTP sent successfully! Check your email or server log.' });
  } catch (error) {
    console.error('SendOTP Error:', error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

const verifyOTP = async (req, res) => {
  try {
    const { target, otp } = req.body;

    if (!target || !otp) {
      return res.status(400).json({ message: 'Target and OTP code are required' });
    }

    const user = await User.findOne({
      $or: [
        { email: target.toLowerCase() },
        { username: target },
        { phoneNumber: target }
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

    await AuditLog.create({
      eventType: 'auth_event',
      userId: user._id,
      payload: { action: 'verify_otp_login' }
    });

    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    res.json({ token, user: formatUserProfile(user) });
  } catch (error) {
    console.error('VerifyOTP Error:', error);
    res.status(500).json({ message: 'OTP verification failed' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { target, otp, newPassword } = req.body;

    if (!target || !otp || !newPassword) {
      return res.status(400).json({ message: 'Target, OTP code, and new password are required' });
    }

    const user = await User.findOne({
      $or: [
        { email: target.toLowerCase() },
        { username: target },
        { phoneNumber: target }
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

    await AuditLog.create({
      eventType: 'auth_event',
      userId: user._id,
      payload: { action: 'reset_password' }
    });

    res.json({ message: 'Password reset successfully! You can now sign in with your new password.' });
  } catch (error) {
    console.error('ResetPassword Error:', error);
    res.status(500).json({ message: 'Password reset failed' });
  }
};

const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { username, fullName, bio, locationUpdateMode, avatarUrl } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (username && username !== user.username) {
      const exists = await User.findOne({ username, _id: { $ne: userId } });
      if (exists) {
        return res.status(400).json({ message: 'Username is already taken' });
      }
      user.username = username;
    }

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

    await AuditLog.create({
      eventType: 'profile_update',
      userId: user._id,
      payload: { username: user.username, bio: user.bio, avatarUrl: user.avatarUrl, locationUpdateMode: user.locationUpdateMode }
    });

    res.json({ message: 'Profile updated successfully', user: formatUserProfile(user) });
  } catch (error) {
    console.error('UpdateProfile Error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

module.exports = {
  register,
  login,
  getMe,
  sendOTP,
  verifyOTP,
  resetPassword,
  updateProfile
};
