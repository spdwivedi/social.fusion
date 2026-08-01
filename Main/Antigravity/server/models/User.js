const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Point'],
    default: 'Point',
    required: true
  },
  coordinates: {
    type: [Number],
    default: [0, 0],
    required: true
  }
}, { _id: false });

const friendRequestSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, default: function() { return this.fullName || this.username; } },
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },
  fullName: { type: String, default: '' },
  email: { type: String, trim: true, lowercase: true, sparse: true },
  phoneNumber: { type: String, trim: true, sparse: true },
  isPhoneVerified: { type: Boolean, default: false },
  isEmailVerified: { type: Boolean, default: false },
  passwordHash: { type: String, required: true },
  role: {
    type: String,
    enum: ['user', 'admin', 'creator', 'supreme_creator', 'developer'],
    default: 'user'
  },
  isDeactivated: { type: Boolean, default: false },
  twoFactorEnabled: { type: Boolean, default: false },
  avatarUrl: { type: String, default: '' },
  bio: { type: String, default: 'Hey there! I am using Social Fusion.' },
  status: { type: String, enum: ['online', 'offline'], default: 'offline' },
  lastSeen: { type: Date, default: Date.now },
  lastActiveLocation: {
    lat: { type: Number },
    lng: { type: Number },
    timestamp: { type: Date, default: Date.now }
  },
  currentLocation: {
    type: pointSchema,
    default: () => ({ type: 'Point', coordinates: [0, 0] })
  },
  locationUpdateMode: { type: String, enum: ['5min', '5sec', 'off'], default: '5min' },
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  friendRequests: [friendRequestSchema],
  blockedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isPrivate: { type: Boolean, default: false },
  otpCode: { type: String },
  otpExpiresAt: { type: Date },
  pendingEmail: { type: String },
  pendingPhone: { type: String }
}, { timestamps: true });

userSchema.index({ currentLocation: '2dsphere' });

module.exports = mongoose.model('User', userSchema);
