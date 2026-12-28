const express = require('express');
const { getBookmarks, toggleBookmark } = require('../controllers/bookmarkController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, getBookmarks);
router.post('/:noteId', protect, toggleBookmark);

module.exports = router;
