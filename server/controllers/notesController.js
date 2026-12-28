const Note = require('../models/Note');
const Order = require('../models/Order');
const Notification = require('../models/Notification');

// Helper: sanitize a note document based on whether user has access
const formatNoteForUser = (noteDoc, purchasedSet, isAdmin) => {
  const note = noteDoc.toObject ? noteDoc.toObject() : { ...noteDoc };
  const price = Number(note.price || 0);
  const isFree = price <= 0;
  const isPurchased = isFree || isAdmin || purchasedSet.has(String(note._id));

  if (isPurchased) {
    return {
      ...note,
      price,
      isFree,
      isPurchased: true,
      isLocked: false
    };
  }

  // Hide actual PDF URL and full content for unpurchased paid notes
  const plain = (note.content || '').replace(/<[^>]*>?/gm, '');
  const excerpt = note.previewText || (plain ? `${plain.slice(0, 140)}${plain.length > 140 ? '...' : ''}` : 'Purchase this note to unlock full PDF/content and receive it directly in your email.');

  return {
    ...note,
    price,
    isFree: false,
    isPurchased: false,
    isLocked: true,
    fileUrl: '',
    content: excerpt
  };
};

// @desc    Get all notes (locks paid notes for non-buyers)
// @route   GET /api/notes
// @access  Public (optional auth)
const getNotes = async (req, res, next) => {
  try {
    const { subject, folder, tag, search, section } = req.query;
    const query = {};

    if (subject) query.subject = subject;
    if (folder) query.folder = folder;
    if (tag) query.tags = tag;
    if (section) {
      if (section === 'notes') {
        query.$or = [{ section: 'notes' }, { section: { $exists: false } }];
      } else {
        query.section = section;
      }
    }
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const notes = await Note.find(query)
      .populate('subject', 'name color course department semester')
      .sort({ isPinned: -1, updatedAt: -1 });

    const isAdmin = req.user?.role === 'admin';
    const purchasedSet = new Set();

    if (req.user && !isAdmin) {
      const paidOrders = await Order.find({ user: req.user._id, status: 'paid' }).select('note');
      paidOrders.forEach((o) => purchasedSet.add(String(o.note)));
    }

    res.json(notes.map((n) => formatNoteForUser(n, purchasedSet, isAdmin)));
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single note (locks paid notes for non-buyers)
// @route   GET /api/notes/:id
// @access  Public (optional auth)
const getNoteById = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id).populate('subject', 'name color course department semester');
    if (!note) {
      res.status(404);
      throw new Error('Note not found');
    }

    const isAdmin = req.user?.role === 'admin';
    const purchasedSet = new Set();
    if (req.user && !isAdmin) {
      const paid = await Order.findOne({ user: req.user._id, note: note._id, status: 'paid' }).select('note');
      if (paid) purchasedSet.add(String(note._id));
    }

    res.json(formatNoteForUser(note, purchasedSet, isAdmin));
  } catch (error) {
    next(error);
  }
};

// @desc    Create a note
// @route   POST /api/notes
// @access  Private/Admin
const createNote = async (req, res, next) => {
  try {
    const { title, content, previewText, section, type, fileUrl, subject, folder, tags, color, isPinned, price } = req.body;
    const numericPrice = Math.max(0, Number(price) || 0);

    const note = await Note.create({
      title,
      content,
      previewText: previewText || '',
      section: section || 'notes',
      type,
      fileUrl,
      price: numericPrice,
      isFree: numericPrice <= 0,
      subject,
      folder,
      tags,
      color,
      isPinned,
      owner: req.user._id
    });

    await Notification.create({
      isGlobal: true,
      isAdminOnly: false,
      title: 'New Content Uploaded',
      message: `New ${section || 'note'} uploaded: ${title}${numericPrice > 0 ? ` (₹${numericPrice})` : ' (Free)'}.`,
      type: 'upload',
      link: `/courses`
    });

    res.status(201).json({
      ...note.toObject(),
      isPurchased: true,
      isLocked: false
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a note
// @route   PUT /api/notes/:id
// @access  Private/Admin
const updateNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      res.status(404);
      throw new Error('Note not found');
    }

    if (note.owner && note.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(401);
      throw new Error('User not authorized');
    }

    const updatePayload = { ...req.body };
    if (updatePayload.price !== undefined) {
      updatePayload.price = Math.max(0, Number(updatePayload.price) || 0);
      updatePayload.isFree = updatePayload.price <= 0;
    }

    const updatedNote = await Note.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { new: true, runValidators: true }
    );

    res.json(updatedNote);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a note
// @route   DELETE /api/notes/:id
// @access  Private/Admin
const deleteNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      res.status(404);
      throw new Error('Note not found');
    }

    if (note.owner && note.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(401);
      throw new Error('User not authorized');
    }

    await note.deleteOne();
    res.json({ message: 'Note removed' });
  } catch (error) {
    next(error);
  }
};

// @desc    Pin/Unpin a note
// @route   POST /api/notes/:id/pin
// @access  Private/Admin
const togglePinNote = async (req, res, next) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      res.status(404);
      throw new Error('Note not found');
    }

    if (note.owner && note.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      res.status(401);
      throw new Error('User not authorized');
    }

    note.isPinned = !note.isPinned;
    await note.save();

    res.json(note);
  } catch (error) {
    next(error);
  }
};

module.exports = { getNotes, getNoteById, createNote, updateNote, deleteNote, togglePinNote };
