const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  courseCode: {
    type: String,
    required: true,
    uppercase: true, // e.g., "SECJ3032"
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true // e.g., "Software Engineering"
  },
  lecturer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Array of students enrolled in this subject
  students: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

module.exports = mongoose.model('Subject', SubjectSchema);