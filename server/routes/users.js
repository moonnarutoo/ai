const express = require('express');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Auth middleware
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

// Admin middleware
const adminMiddleware = async (req, res, next) => {
  try {
    if (!req.user.isAdmin) {
      return res.status(403).json({ error: 'Access denied. Admin required.' });
    }
    next();
  } catch (error) {
    res.status(403).json({ error: 'Access denied' });
  }
};

// Get all users (Admin only)
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find()
      .select('email name dailyLimit usedMessages lastReset isAdmin subscription createdAt')
      .sort({ createdAt: -1 });
    
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Update user (Admin only)
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { dailyLimit, subscription, isAdmin } = req.body;

    const user = await User.findByIdAndUpdate(
      id,
      { dailyLimit, subscription, isAdmin },
      { new: true, runValidators: true }
    ).select('email name dailyLimit usedMessages isAdmin subscription');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ 
      message: 'User updated successfully',
      user 
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Reset user messages (Admin only)
router.post('/:id/reset-messages', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.usedMessages = 0;
    user.lastReset = new Date();
    await user.save();

    res.json({ 
      message: 'User messages reset successfully',
      user: {
        id: user._id,
        email: user.email,
        usedMessages: user.usedMessages,
        lastReset: user.lastReset
      }
    });
  } catch (error) {
    console.error('Reset messages error:', error);
    res.status(500).json({ error: 'Failed to reset messages' });
  }
});

// Get user statistics (Admin only)
router.get('/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: '$subscription',
          totalUsers: { $sum: 1 },
          activeToday: {
            $sum: {
              $cond: [
                { $eq: [{ $dateToString: { format: "%Y-%m-%d", date: "$lastReset" } }, { $dateToString: { format: "%Y-%m-%d", date: new Date() } }] },
                1,
                0
              ]
            }
          },
          avgMessagesUsed: { $avg: '$usedMessages' },
          totalMessagesUsed: { $sum: '$usedMessages' }
        }
      }
    ]);

    const totalStats = await User.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          adminUsers: { $sum: { $cond: [{ $eq: ['$isAdmin', true] }, 1, 0] } },
          premiumUsers: { $sum: { $cond: [{ $eq: ['$subscription', 'premium'] }, 1, 0] } },
          enterpriseUsers: { $sum: { $cond: [{ $eq: ['$subscription', 'enterprise'] }, 1, 0] } }
        }
      }
    ]);

    res.json({
      bySubscription: stats,
      overall: totalStats[0] || {}
    });
  } catch (error) {
    console.error('User stats error:', error);
    res.status(500).json({ error: 'Failed to fetch user statistics' });
  }
});

module.exports = router;