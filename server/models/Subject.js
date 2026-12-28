const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  course: { type: String, required: true, default: 'B.Tech' },
  department: { type: String, default: 'General' },
  semester: { type: Number, required: true, min: 1, max: 12 },
  color: { type: String, default: '#2563eb' },
  emoji: { type: String, default: '📚' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Subject', subjectSchema);
