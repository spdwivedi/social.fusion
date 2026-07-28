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
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/snaps', snapRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/posts', postRoutes);

app.get('/', (req, res) => {
  res.send('Social Fusion API is running');
});

// Socket.io connection & presence handling
io.on('connection', async (socket) => {
  const userId = socket.handshake.auth?.userId || socket.handshake.query?.userId;
  console.log(`Socket connected: ${socket.id}, User ID: ${userId}`);

  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    try {
      socket.userId = userId;
      await User.findByIdAndUpdate(userId, { status: 'online' });
      io.emit('user_status_change', { userId, status: 'online' });
    } catch (err) {
      console.error('Error updating user online status:', err);
    }
  }

  socket.on('disconnect', async () => {
    console.log(`Socket disconnected: ${socket.id}, User ID: ${socket.userId}`);
    if (socket.userId && mongoose.Types.ObjectId.isValid(socket.userId)) {
      try {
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
