const User = require('../models/User');

/**
 * @desc    Get currently logged-in user's profile
 * @route   GET /api/users/profile
 * @access  Protected (JWT required)
 */
const getProfile = async (req, res) => {
  return res.status(200).json({
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
};

/**
 * @desc    Update currently logged-in user's username
 * @route   PUT /api/users/profile
 * @access  Protected (JWT required)
 */
const updateProfile = async (req, res) => {
  try {
    const { username } = req.body;

    if (!username || username.trim().length < 2) {
      return res.status(400).json({
        message: 'Username must be at least 2 characters long.',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { username: username.trim() },
      { new: true, runValidators: true }
    ).select('-password');

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: {
        id: updatedUser._id,
        username: updatedUser.username,
        email: updatedUser.email,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while updating profile.',
      error: error.message,
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
