const express = require('express');
const verifyToken = require('../middleware/authMiddleware');
const Message = require('../models/Message');

const router = express.Router();

/**
 * @desc    Fetch recent chat messages for a room
 * @route   GET /api/chat/messages?room=general
 * @access  Protected (JWT required)
 */
router.get('/messages', verifyToken, async (req, res) => {
  try {
    const room = (req.query.room || 'general').trim();
    const messages = await Message.find({ room })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      room,
      messages: messages.reverse(),
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while loading chat messages.',
      error: error.message,
    });
  }
});

module.exports = router;
