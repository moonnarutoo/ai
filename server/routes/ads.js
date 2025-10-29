const express = require('express');
const Advertisement = require('../models/Advertisement');
const router = express.Router();

// Get active ads
router.get('/', async (req, res) => {
  try {
    const { position } = req.query;
    
    console.log('Fetching ads for position:', position);
    
    const filter = { 
      active: true,
      expiresAt: { $gt: new Date() }
    };
    
    if (position) {
      filter.position = position;
    }

    const ads = await Advertisement.find(filter).sort({ createdAt: -1 });
    
    console.log('Found ads:', ads.length);
    
    // Increment impressions for each ad
    try {
      await Promise.all(ads.map(ad => ad.incrementImpressions()));
    } catch (impressionError) {
      console.error('Error incrementing impressions:', impressionError);
    }
    
    res.json(ads);
  } catch (error) {
    console.error('Get ads error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch ads',
      details: error.message 
    });
  }
});

// Create new ad
router.post('/', async (req, res) => {
  try {
    const { title, content, position, imageUrl, link } = req.body;

    console.log('Creating new ad with data:', { title, content, position, imageUrl, link });

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    // ?????? ?? ?? ?????? ????
    const validPositions = ['top', 'bottom', 'left', 'right'];
    if (position && !validPositions.includes(position)) {
      return res.status(400).json({ error: 'Invalid position' });
    }

    const ad = new Advertisement({
      title: title.trim(),
      content: content.trim(),
      position: position || 'top',
      imageUrl: imageUrl || '',
      link: link || ''
    });

    await ad.save();
    console.log('Ad created successfully:', ad._id);
    
    res.status(201).json({ 
      message: 'Advertisement created successfully',
      ad 
    });
  } catch (error) {
    console.error('Create ad error:', error);
    res.status(500).json({ 
      error: 'Failed to create advertisement',
      details: error.message 
    });
  }
});

// ???? ??? endpoints ???? ??? ??...
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const ad = await Advertisement.findByIdAndUpdate(
      id, 
      updates, 
      { new: true, runValidators: true }
    );

    if (!ad) {
      return res.status(404).json({ error: 'Advertisement not found' });
    }

    res.json({ 
      message: 'Advertisement updated successfully',
      ad 
    });
  } catch (error) {
    console.error('Update ad error:', error);
    res.status(500).json({ 
      error: 'Failed to update advertisement',
      details: error.message 
    });
  }
});

// Record ad impression
router.post('/:id/impression', async (req, res) => {
  try {
    const { id } = req.params;
    
    const ad = await Advertisement.findById(id);
    if (!ad) {
      return res.status(404).json({ error: 'Advertisement not found' });
    }

    await ad.incrementImpressions();
    res.json({ message: 'Impression recorded' });
  } catch (error) {
    console.error('Impression recording error:', error);
    res.status(500).json({ 
      error: 'Failed to record impression',
      details: error.message 
    });
  }
});

// Record ad click
router.post('/:id/click', async (req, res) => {
  try {
    const { id } = req.params;
    
    const ad = await Advertisement.findById(id);
    if (!ad) {
      return res.status(404).json({ error: 'Advertisement not found' });
    }

    await ad.incrementClicks();
    res.json({ message: 'Click recorded' });
  } catch (error) {
    console.error('Click recording error:', error);
    res.status(500).json({ 
      error: 'Failed to record click',
      details: error.message 
    });
  }
});

module.exports = router;