const mongoose = require('mongoose');

/**
 * Chat Message Schema
 * Stores real-time Socket.IO chat messages for persistence across reloads.
 */
const messageSchema = new mongoose.Schema(
  {
    room: {
      type: String,
      default: 'general',
      trim: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderName: {
      type: String,
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    text: {
      type: String,
      required: [true, 'Message text cannot be empty'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Message', messageSchema);
