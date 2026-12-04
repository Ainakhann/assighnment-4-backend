const express = require('express');
const verifyToken = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const {
  getAllUsers,
  getAllNotes,
  getPlatformStats,
  deleteUser,
} = require('../controllers/adminController');

const router = express.Router();

// Every admin route requires BOTH a valid JWT and the 'admin' role
router.use(verifyToken, authorizeRoles('admin'));

router.get('/users', getAllUsers);
router.get('/notes', getAllNotes);
router.get('/stats', getPlatformStats);
router.delete('/users/:id', deleteUser);

module.exports = router;
