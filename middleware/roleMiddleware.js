const { appEvents } = require('../events/appEvents');

/**
 * Role-Based Access Control (RBAC) Middleware
 * Checks if the authenticated user's role is included in the allowed roles.
 * Must be used AFTER verifyToken middleware.
 *
 * Example: router.get('/users', verifyToken, authorizeRoles('admin'), getAllUsers);
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Unauthorized: User not authenticated.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      appEvents.emit('access:denied', {
        reason: `Role '${req.user.role}' is not authorized (requires: ${allowedRoles.join(', ')})`,
        path: req.originalUrl,
        userId: req.user._id.toString(),
      });
      return res.status(403).json({
        message: 'Forbidden: Access denied. You do not have the required role.',
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
