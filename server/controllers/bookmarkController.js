const User = require('../models/User');
const Note = require('../models/Note');
const Order = require('../models/Order');

// @desc    Get user's bookmarked/saved notes (respecting paid lock)
// @route   GET /api/bookmarks
// @access  Private
const getBookmarks = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: 'savedNotes',
        populate: { path: 'subject', select: 'name course department semester' }
      });

    const isAdmin = req.user.role === 'admin';
    const purchasedSet = new Set();
    if (!isAdmin) {
      const paid = await Order.find({ user: req.user._id, status: 'paid' }).select('note');
      paid.forEach((o) => purchasedSet.add(String(o.note)));
    }

    const notes = (user?.savedNotes || []).filter(Boolean).map((doc) => {
      const n = doc.toObject();
      const price = Number(n.price || 0);
      const isFree = price <= 0;
      const isPurchased = isFree || isAdmin || purchasedSet.has(String(n._id));
      if (isPurchased) {
        return { ...n, price, isFree, isPurchased: true, isLocked: false };
      }
      return {
        ...n,
        price,
        isFree: false,
        isPurchased: false,
        isLocked: true,
        fileUrl: '',
        content: n.previewText || 'Purchase to unlock full PDF & email delivery.'
      };
    });

    res.json(notes);
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle bookmark for a note
// @route   POST /api/bookmarks/:noteId
// @access  Private
const toggleBookmark = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.noteId);
    if (!note) {
      res.status(404);
      throw new Error('Note not found');
    }

    const user = await User.findById(req.user._id);
    const exists = user.savedNotes.some((id) => String(id) === String(note._id));

    if (exists) {
      user.savedNotes = user.savedNotes.filter((id) => String(id) !== String(note._id));
    } else {
      user.savedNotes.push(note._id);
    }

    await user.save();
    res.json({
      saved: !exists,
      savedNotes: user.savedNotes.map(String)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBookmarks, toggleBookmark };
