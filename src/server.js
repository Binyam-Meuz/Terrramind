require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const connectDB = require('./config/db');

// Models
const User = require('./models/User');
const Group = require('./models/Group');
const Message = require('./models/Message');
const Report = require('./models/Report');

// Routes
const authRoutes = require('./routes/auth');        // OTP, register, reset password
const loginRoutes = require('./routes/login');      // login only
const groupRoutes = require('./routes/groups');
const messageRoutes = require('./routes/messageRoutes');
const chatbotRoutes = require('./routes/chatbot');
const reflectionRoutes = require('./routes/reflection');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || '*', methods: ['GET', 'POST'] },
});

// --- Connect to MongoDB ---
connectDB();

// --- Middleware ---
app.use(helmet());
app.use(express.json());
app.use(cors());
app.use(morgan('dev'));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })); // 15 min, 100 requests

// --- Routes ---
app.use('/auth', authRoutes);       // OTP, register, reset password
app.use('/login', loginRoutes);     // login route separately
app.use('/groups', groupRoutes);
app.use('/messages', messageRoutes);
app.use('/api/reflection', reflectionRoutes);
app.use('/admin', adminRoutes);
app.use('/api', chatbotRoutes);

app.get('/', (req, res) => res.json({ message: 'TerraMind Backend connected ✅' }));

// --- SOCKET.IO EVENTS ---
io.on('connection', (socket) => {
  console.log('🟢 User connected:', socket.id);

  socket.on('joinGroup', async ({ groupId, userId }) => {
    try {
      const user = await User.findById(userId);
      if (!user) return;

      socket.join(groupId);
      io.to(groupId).emit('systemMessage', { text: `${user.alias || 'Anonymous'} joined the group.` });
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('sendMessage', async ({ groupId, userId, text, media }) => {
    try {
      const user = await User.findById(userId);
      if (!user || user.isBanned) return;

      const message = await Message.create({
        group: groupId,
        sender: user._id,
        senderAlias: user.alias || 'Anonymous',
        text,
        media,
      });

      io.to(groupId).emit('newMessage', message);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('deleteMessage', async ({ messageId, userId }) => {
    try {
      const user = await User.findById(userId);
      const message = await Message.findById(messageId);
      if (!user || !message) return;

      if (user.role === 'admin' || message.sender.equals(user._id)) {
        await message.deleteOne();
        io.to(message.group.toString()).emit('messageDeleted', messageId);
      } else {
        message.deletedFor.push(user._id);
        await message.save();
        socket.emit('messageDeleted', messageId); // only for self
      }
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('reportMessage', async ({ messageId, reporterId, reason }) => {
    try {
      const report = await Report.create({ message: messageId, reporter: reporterId, reason });
      const message = await Message.findById(messageId);
      io.to(message.group.toString()).emit('messageReported', { reportId: report._id });
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('banUser', async ({ targetId, userId, groupId }) => {
    try {
      const admin = await User.findById(userId);
      if (!admin || admin.role !== 'admin') return;

      const target = await User.findById(targetId);
      if (!target) return;

      target.isBanned = true;
      await target.save();
      io.to(groupId).emit('userBanned', targetId);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on('disconnect', () => console.log('🔴 User disconnected:', socket.id));
});

// --- Start server ---
server.listen(process.env.PORT || 5000, () => {
  console.log(`🚀 Server + Socket.IO running on port ${process.env.PORT || 5000}`);
});

module.exports = { app, server, io };
