const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema({
  // Which task is this for?
  assessment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assessment',
    required: true
  },
  // Who submitted it?
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // The actual uploaded file.
  // Not required: Quizzes use a sentinel string and Manual (physically-marked)
  // assessments have no file at all — the lecturer keys the mark in directly.
  submissionFileUrl: {
    type: String,
    default: ''
  },
  // The system-generated or lecturer-adjusted mark
  score: {
    type: Number,
    default: null
  },
  maxScore: {
    type: Number,
    default: 100
  },
  // Tracks the flow of grading
  status: {
    type: String,
    enum: ['Submitted', 'System Graded', 'Validated'],
    default: 'Submitted'
  },
  lecturerNotes: {
    type: String,
    default: ''
  },
  //shows the breakdown of how the AI arrived at the score (for transparency)
  aiBreakdown: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Submission', SubmissionSchema);