const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

// Middleware
app.use(cors({
  origin: "*",
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-chat-app', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

mongoose.connection.on('connected', () => {
  console.log('? Connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('? MongoDB connection error:', err);
});

// Models
const User = require('./models/User');
const Advertisement = require('./models/Advertisement');
const RAGDocument = require('./models/RAGDocument');
const ChatMessage = require('./models/ChatMessage');

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/rag', require('./routes/rag'));
app.use('/api/ads', require('./routes/ads'));
app.use('/api/users', require('./routes/users'));

// Socket.io
io.on('connection', (socket) => {
  console.log('?? User connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('? User disconnected:', socket.id);
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'AI Chat Server is running',
    timestamp: new Date().toISOString(),
    port: PORT
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('?? Error:', err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: err.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`?? Server running on http://${HOST}:${PORT}`);
  console.log(`?? Access via: http://localhost:${PORT} or http://YOUR_SERVER_IP:${PORT}`);
  console.log(`?? Health check: http://${HOST}:${PORT}/api/health`);
});

module.exports = app;