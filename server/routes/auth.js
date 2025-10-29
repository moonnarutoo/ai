const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// ????? ?????? admin ??????? ??? ?? ??? ?????
const createDefaultAdmin = async () => {
  try {
    const adminExists = await User.findOne({ email: 'admin@example.com' });
    if (!adminExists) {
      const adminUser = new User({
        name: '???? ??????',
        email: 'admin@example.com',
        password: 'admin123', // ???? ??????? ????????
        isAdmin: true,
        dailyLimit: 1000
      });
      await adminUser.save();
      console.log('? ?? ????? ?????? admin ???????');
    }
  } catch (error) {
    console.error('Error creating default admin:', error);
  }
};

// ??????? ?????? ??? ????? ???????
createDefaultAdmin();

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // ???? ?? ????????
    if (!email || !password || !name) {
      return res.status(400).json({ error: '???? ?????? ??????' });
    }

    // ???? ?? ??? ?????? ??????????
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: '???? ?????? ?????????? ??? ?????' });
    }

    // ???? ?? ??? ???? ??????
    if (password.length < 6) {
      return res.status(400).json({ error: '???? ?????? ??? ?? ???? 6 ???? ??? ?????' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: '?????? ?????????? ???? ??????' });
    }

    // Create new user
    const user = new User({ 
      email, 
      password, 
      name,
      dailyLimit: 50, // ?? ???????
      isAdmin: false 
    });
    await user.save();

    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email }, 
      JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: '?? ????? ?????? ?????',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        dailyLimit: user.dailyLimit,
        usedMessages: user.usedMessages,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: '??? ?? ??????' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // ???? ?? ????????
    if (!email || !password) {
      return res.status(400).json({ error: '?????? ?????????? ????? ?????? ???????' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: '?????? ?????????? ?? ???? ?????? ??? ?????' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ error: '?????? ?????????? ?? ???? ?????? ??? ?????' });
    }

    // Reset daily messages if needed
    await user.resetDailyMessages();

    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email }, 
      JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.json({
      message: '?? ????? ?????? ?????',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        dailyLimit: user.dailyLimit,
        usedMessages: user.usedMessages,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: '??? ?? ??????' });
  }
});

// Verify token middleware
const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      email: req.user.email,
      name: req.user.name,
      dailyLimit: req.user.dailyLimit,
      usedMessages: req.user.usedMessages,
      isAdmin: req.user.isAdmin
    }
  });
});

module.exports = router;