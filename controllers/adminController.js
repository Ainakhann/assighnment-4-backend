const mongoose = require('mongoose');
const User = require('../models/User');
const Note = require('../models/Note');
const Message = require('../models/Message');
const { getRecentEvents } = require('../events/appEvents');

/**
 * @desc    Get all registered users (passwords excluded)
 * @route   GET /api/admin/users
 * @access  Admin only
 */
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json({
      count: users.length,
      users,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while fetching users.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get all notes across the platform
 * @route   GET /api/admin/notes
 * @access  Admin only
 */
const getAllNotes = async (req, res) => {
  try {
    const notes = await Note.find()
      .populate('user', 'username email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: notes.length,
      notes,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while fetching all notes.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get platform summary statistics and recent EventEmitter activity logs
 * @route   GET /api/admin/stats
 * @access  Admin only
 */
const getPlatformStats = async (req, res) => {
  try {
    const [totalUsers, totalNotes, totalMessages] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      Message.countDocuments(),
    ]);

    return res.status(200).json({
      stats: {
        totalUsers,
        totalNotes,
        totalMessages,
      },
      recentEvents: getRecentEvents(),
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while fetching platform stats.',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete a user and their notes
 * @route   DELETE /api/admin/users/:id
 * @access  Admin only
 */
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID format.' });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        message: 'Admins cannot delete their own account.',
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await Note.deleteMany({ user: id });
    await user.deleteOne();

    return res.status(200).json({
      message: `User '${user.username}' and their notes were deleted.`,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while deleting user.',
      error: error.message,
    });
  }
};

module.exports = {
  getAllUsers,
  getAllNotes,
  getPlatformStats,
  deleteUser,
};
