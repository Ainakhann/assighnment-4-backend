const express = require('express');
const { registerUser, loginUser } = require('../controllers/authController');

const router = express.Router();

// Public authentication routes
router.post('/register', registerUser);
router.post('/signup', registerUser); // Friendly alias
router.post('/login', loginUser);

module.exports = router;
