const mongoose = require('mongoose');

/**
 * Feedback (Automated Feedback Module)
 *  - UC005 Generate Feedback: system creates a draft (status "Pending Validation").
 *  - UC004 Validate Feedback: lecturer approves / edits / rejects it.
 *  - UC003 View Feedback (student): can read feedback once "Approved".
 */
const FeedbackSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  lecturer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // The feedback message (AI-generated draft, editable by the lecturer)
  content: {
    type: String,
    required: true
  },
  // Validation lifecycle
  status: {
    type: String,
    enum: ['Pending Validation', 'Approved', 'Rejected'],
    default: 'Pending Validation'
  },
  // Was the draft edited by the lecturer before approval?
  edited: { type: Boolean, default: false },
  // Read tracking for the student-facing view (UC003)
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Feedback', FeedbackSchema);
