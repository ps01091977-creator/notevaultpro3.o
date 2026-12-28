const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  previewText: { type: String, default: '' },
  section: { type: String, enum: ['notes', 'pyqs', 'quantum', 'syllabus'], default: 'notes' },
  type: { type: String, enum: ['text', 'pdf'], default: 'text' },
  fileUrl: { type: String, default: '' },
  price: { type: Number, default: 0, min: 0 },
  isFree: { type: Boolean, default: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  folder: { type: mongoose.Schema.Types.ObjectId, ref: 'Folder' },
  tags: [{ type: String }],
  color: { type: String, default: '#2563eb' },
  isPinned: { type: Boolean, default: false },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Note', noteSchema);
