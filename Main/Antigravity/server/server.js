const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const User = require('./models/User');
const AuditLog = require('./models/AuditLog');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const creatorRoutes = require('./routes/creatorRoutes');
const supportRoutes = require('./routes/supportRoutes');
const userRoutes = require('./routes/userRoutes');
const publicRoutes = require('./routes/publicRoutes');
const snapRoutes = require('./routes/snapRoutes');
const messageRoutes = require('./routes/messageRoutes');
const postRoutes = require('./routes/postRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://social-fusion.spdwivedi.me",
      process.env.CLIENT_URL
    ].filter(Boolean),
    methods: ["GET", "POST"],
    credentials: true
  }
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/creator', creatorRoutes);
app.use('/api/system', adminRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/snaps', snapRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/posts', postRoutes);

app.get('/', (req, res) => {
  res.send('Social Fusion API is running');
});

// Map of userId -> socketId
const userSocketMap = new Map();

// Export function to fetch active sockets for creator dashboard
app.get('/api/creator/live-sockets', (req, res) => {
  const activeList = [];
  userSocketMap.forEach((socketId, userId) => {
    activeList.push({ userId, socketId, connectedAt: new Date() });
  });
  res.json(activeList);
});

// Socket.io connection, presence, WebRTC Signaling & Typing Indicators
io.on('connection', async (socket) => {
  const userId = socket.handshake.auth?.userId || socket.handshake.query?.userId;
  console.log(`Socket connected: ${socket.id}, User ID: ${userId}`);

  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    try {
      socket.userId = userId;
      userSocketMap.set(userId.toString(), socket.id);
      socket.join(userId.toString());
      await User.findByIdAndUpdate(userId, { status: 'online' });
      io.emit('user_status_change', { userId, status: 'online' });
    } catch (err) {
      console.error('Error updating user online status:', err);
    }
  }

  // Real-Time Typing Indicators
  socket.on('typing', ({ recipientId }) => {
    if (recipientId) {
      io.to(recipientId.toString()).emit('user_typing', { senderId: socket.userId });
    }
  });

  socket.on('stop_typing', ({ recipientId }) => {
    if (recipientId) {
      io.to(recipientId.toString()).emit('user_stop_typing', { senderId: socket.userId });
    }
  });

  // WebRTC Calling Signaling Events
  socket.on('call_user', ({ toUserId, signalData, callerInfo, callType }) => {
    console.log(`Call initiated from ${socket.userId} to ${toUserId}`);
    io.to(toUserId.toString()).emit('incoming_call', {
      fromUserId: socket.userId,
      callerInfo,
      signalData,
      callType
    });
  });

  socket.on('accept_call', ({ toUserId, signalData }) => {
    console.log(`Call accepted by ${socket.userId} for ${toUserId}`);
    io.to(toUserId.toString()).emit('call_accepted', {
      signalData,
      fromUserId: socket.userId
    });
  });

  socket.on('reject_call', ({ toUserId }) => {
    console.log(`Call rejected by ${socket.userId} for ${toUserId}`);
    io.to(toUserId.toString()).emit('call_rejected', {
      fromUserId: socket.userId
    });
  });

  socket.on('ice_candidate', ({ toUserId, candidate }) => {
    io.to(toUserId.toString()).emit('ice_candidate', {
      candidate,
      fromUserId: socket.userId
    });
  });

  socket.on('end_call', ({ toUserId }) => {
    console.log(`Call ended by ${socket.userId} for ${toUserId}`);
    io.to(toUserId.toString()).emit('end_call', {
      fromUserId: socket.userId
    });
  });

  // Deletion Real-Time Sync
  socket.on('delete_message', ({ messageId, recipientId }) => {
    if (recipientId) {
      io.to(recipientId.toString()).emit('message_deleted', { messageId });
    }
  });

  socket.on('delete_post', ({ postId }) => {
    io.emit('post_deleted', { postId });
  });

  socket.on('disconnect', async () => {
    console.log(`Socket disconnected: ${socket.id}, User ID: ${socket.userId}`);
    if (socket.userId && mongoose.Types.ObjectId.isValid(socket.userId)) {
      try {
        userSocketMap.delete(socket.userId.toString());
        const lastSeen = new Date();
        await User.findByIdAndUpdate(socket.userId, { status: 'offline', lastSeen });
        io.emit('user_status_change', { userId: socket.userId, status: 'offline', lastSeen });
      } catch (err) {
        console.error('Error updating user offline status:', err);
      }
    }
  });
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('MONGO_URI is missing from environment variables');
  process.exit(1);
}

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch((err) => console.error('MongoDB connection error:', err));

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
