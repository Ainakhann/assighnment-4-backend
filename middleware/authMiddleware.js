const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { appEvents } = require('../events/appEvents');

/**
 * Authentication Middleware
 * Verifies the JWT passed in the Authorization header: "Bearer YOUR_JWT_TOKEN".
 * - Returns 401 Unauthorized if the token is missing.
 * - Returns 403 Forbidden if the token is invalid or expired.
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check if Authorization header exists and uses Bearer format
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      appEvents.emit('access:denied', {
        reason: 'Missing Authorization Bearer token',
        path: req.originalUrl,
      });
      return res.status(401).json({
        message: 'Unauthorized: Access token is missing.',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      appEvents.emit('access:denied', {
        reason: 'Empty token after Bearer prefix',
        path: req.originalUrl,
      });
      return res.status(401).json({
        message: 'Unauthorized: Access token is missing.',
      });
    }

    // Verify JWT token using secret from .env
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch current user from DB (excluding password) so role/existence are up to date
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      appEvents.emit('access:denied', {
        reason: 'Token user no longer exists',
        path: req.originalUrl,
        userId: decoded.id,
      });
      return res.status(403).json({
        message: 'Forbidden: User associated with token not found.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    appEvents.emit('access:denied', {
      reason: `Invalid or expired JWT: ${error.message}`,
      path: req.originalUrl,
    });
    return res.status(403).json({
      message: 'Forbidden: Invalid or expired token.',
    });
  }
};

module.exports = verifyToken;
