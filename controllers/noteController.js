const mongoose = require('mongoose');
const Note = require('../models/Note');
const { appEvents } = require('../events/appEvents');

/**
 * @desc    Create a new personal note
 * @route   POST /api/notes
 * @access  Protected (JWT required)
 */
const createNote = async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({
        message: 'Both title and content are required.',
      });
    }

    const note = await Note.create({
      title: title.trim(),
      content: content.trim(),
      user: req.user._id,
    });

    appEvents.emit('note:created', {
      noteId: note._id.toString(),
      userId: req.user._id.toString(),
      title: note.title,
    });

    return res.status(201).json({
      message: 'Note created successfully.',
      note,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while creating note.',
      error: error.message,
    });
  }
};

/**
 * @desc    Get all personal notes belonging to the logged-in user
 * @route   GET /api/notes
 * @access  Protected (JWT required)
 */
const getMyNotes = async (req, res) => {
  try {
    const notes = await Note.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      count: notes.length,
      notes,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while fetching notes.',
      error: error.message,
    });
  }
};

/**
 * Helper to fetch a note by ID and verify the requester owns it.
 */
async function findOwnedNote(noteId, userId, path, res) {
  if (!mongoose.Types.ObjectId.isValid(noteId)) {
    res.status(400).json({ message: 'Invalid note ID format.' });
    return null;
  }

  const note = await Note.findById(noteId);
  if (!note) {
    res.status(404).json({ message: 'Note not found.' });
    return null;
  }

  if (note.user.toString() !== userId.toString()) {
    appEvents.emit('access:denied', {
      reason: 'Attempted to access another user note',
      path,
      userId: userId.toString(),
    });
    res.status(403).json({
      message: 'Forbidden: You can only access or modify your own notes.',
    });
    return null;
  }

  return note;
}

/**
 * @desc    Get a single personal note by ID
 * @route   GET /api/notes/:id
 * @access  Protected (Owner only)
 */
const getNoteById = async (req, res) => {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id, req.originalUrl, res);
    if (!note) return;

    return res.status(200).json({ note });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while fetching note.',
      error: error.message,
    });
  }
};

/**
 * @desc    Update a personal note by ID
 * @route   PUT /api/notes/:id
 * @access  Protected (Owner only)
 */
const updateNote = async (req, res) => {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id, req.originalUrl, res);
    if (!note) return;

    const { title, content } = req.body;

    if (!title && !content) {
      return res.status(400).json({
        message: 'Provide at least a new title or content to update.',
      });
    }

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: 'Title cannot be empty.' });
      }
      note.title = title.trim();
    }

    if (content !== undefined) {
      if (!content.trim()) {
        return res.status(400).json({ message: 'Content cannot be empty.' });
      }
      note.content = content.trim();
    }

    const updatedNote = await note.save();

    appEvents.emit('note:updated', {
      noteId: updatedNote._id.toString(),
      userId: req.user._id.toString(),
      title: updatedNote.title,
    });

    return res.status(200).json({
      message: 'Note updated successfully.',
      note: updatedNote,
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while updating note.',
      error: error.message,
    });
  }
};

/**
 * @desc    Delete a personal note by ID
 * @route   DELETE /api/notes/:id
 * @access  Protected (Owner only)
 */
const deleteNote = async (req, res) => {
  try {
    const note = await findOwnedNote(req.params.id, req.user._id, req.originalUrl, res);
    if (!note) return;

    await note.deleteOne();

    appEvents.emit('note:deleted', {
      noteId: req.params.id,
      userId: req.user._id.toString(),
    });

    return res.status(200).json({
      message: 'Note deleted successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Server error while deleting note.',
      error: error.message,
    });
  }
};

module.exports = {
  createNote,
  getMyNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
