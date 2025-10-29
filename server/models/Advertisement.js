const mongoose = require('mongoose');

const advertisementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: { 
    type: String, 
    required: true 
  },
  position: { 
    type: String, 
    enum: ['top', 'bottom', 'left', 'right'], 
    default: 'top' 
  },
  active: { 
    type: Boolean, 
    default: true 
  },
  imageUrl: {
    type: String,
    default: ''
  },
  link: {
    type: String,
    default: ''
  },
  clicks: {
    type: Number,
    default: 0
  },
  impressions: {
    type: Number,
    default: 0
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
});

// Increment impressions
advertisementSchema.methods.incrementImpressions = function() {
  this.impressions += 1;
  return this.save();
};

// Increment clicks
advertisementSchema.methods.incrementClicks = function() {
  this.clicks += 1;
  return this.save();
};

module.exports = mongoose.model('Advertisement', advertisementSchema);