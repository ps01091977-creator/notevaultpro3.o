const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: {
    type: String,
    enum: ['school', 'college', 'competitive'],
    default: 'college'
  },
  stream: {
    type: String,
    default: 'General'
  },
  description: {
    type: String,
    default: ''
  },
  levelLabel: {
    type: String,
    enum: ['Class', 'Semester', 'Year', 'Stage'],
    default: 'Semester'
  },
  durationYears: { type: Number, required: true },
  maxSemesters: { type: Number, required: true },
  branches: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);
