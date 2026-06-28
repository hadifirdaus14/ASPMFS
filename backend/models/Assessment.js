const mongoose = require('mongoose');

const AssessmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  dueDate: { type: Date, required: true },
  
  // Determines if this is a File Upload, a Quiz, or a Manual (physically marked) assessment
  assessmentType: {
    type: String,
    enum: ['File', 'Quiz', 'Manual'],
    default: 'File'
  },

  // How much this assessment contributes to the final Subject grade (e.g., 20 for 20%)
  weightage: {
    type: Number,
    required: true,
    default: 10
  },

  // Manual Specific: full marks for a physically-graded assessment (e.g., Midterm out of 40)
  // Used as the maxScore when the lecturer keys in each student's raw mark.
  maxMarks: { type: Number, default: 100 },

  // File Specific (Now optional, because quizzes don't need rubric files)
  rubricFileUrl: { type: String, required: false },
  questionFileUrl: { type: String, required: false },
  allowedFileTypes: { type: String, default: '.pdf, .docx' },

  // Quiz Specific
  timeLimit: { type: Number, required: false }, // Stored in minutes
  questions: [{
    questionText: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswerIndex: { type: Number, required: true } // Saves which option (0, 1, 2, or 3) is correct
  }]
  
}, { timestamps: true });

module.exports = mongoose.model('Assessment', AssessmentSchema);