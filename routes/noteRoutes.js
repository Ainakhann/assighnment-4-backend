const express = require('express');
const verifyToken = require('../middleware/authMiddleware');
const {
  createNote,
  getMyNotes,
  getNoteById,
  updateNote,
  deleteNote,
} = require('../controllers/noteController');

const router = express.Router();

// All Notes routes require JWT authentication
router.use(verifyToken);

router.post('/', createNote);
router.get('/', getMyNotes);
router.get('/:id', getNoteById);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

module.exports = router;
