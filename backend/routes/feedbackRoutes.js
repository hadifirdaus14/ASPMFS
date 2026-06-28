const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');
const Subject = require('../models/Subject');
const Assessment = require('../models/Assessment');
const Submission = require('../models/Submission');
const { protect } = require('../middleware/authMiddleware');
const { calculateSubjectPerformance } = require('../utils/gradeCalculator');
const { generateStudentFeedback } = require('../utils/feedbackGenerator');

// @route   POST /api/feedback/generate
// @desc    UC005: Generate a draft feedback for a student in a subject (Lecturer)
router.post('/generate', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can generate feedback' });
    }

    const { subjectId, studentId } = req.body;
    if (!subjectId || !studentId) {
      return res.status(400).json({ message: 'Subject and student are required' });
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const student = await Subject.findOne({ _id: subjectId, students: studentId });
    if (!student) {
      return res.status(404).json({ message: 'Student is not enrolled in this subject' });
    }

    // Gather the student's graded performance for this subject
    const allAssessments = await Assessment.find({ subject: subjectId });
    const assessmentIds = allAssessments.map(a => a._id);
    const submissions = await Submission.find({
      student: studentId,
      assessment: { $in: assessmentIds },
      score: { $ne: null }
    });

    // EF1: Insufficient data for meaningful feedback
    if (submissions.length === 0) {
      return res.status(400).json({ message: 'Insufficient performance data' });
    }

    const stats = calculateSubjectPerformance(submissions, allAssessments);
    const assessmentBreakdown = submissions.map(sub => {
      const a = allAssessments.find(x => x._id.toString() === sub.assessment.toString());
      return {
        title: a ? a.title : 'Assessment',
        type: a ? a.assessmentType : 'Unknown',
        scorePercent: Math.round((sub.score / (sub.maxScore || 100)) * 100)
      };
    });

    // Fetch the student's name for a personalized message
    const studentDoc = await Subject.findById(subjectId).populate('students', 'name');
    const matched = studentDoc.students.find(s => s._id.toString() === studentId.toString());

    let content;
    try {
      content = await generateStudentFeedback({
        studentName: matched ? matched.name : 'Student',
        courseCode: subject.courseCode,
        subjectName: subject.name,
        currentPercentage: stats.currentPercentage,
        letterGrade: stats.letterGrade,
        assessmentBreakdown
      });
    } catch (aiErr) {
      console.error('🔥 FEEDBACK GENERATION ERROR:', aiErr);
      return res.status(500).json({ message: 'Failed to generate feedback. Please try again.' });
    }

    // Save the draft for validation (status defaults to "Pending Validation")
    const feedback = await Feedback.create({
      student: studentId,
      subject: subjectId,
      lecturer: req.user._id,
      content
    });

    await feedback.populate('student', 'name username');
    await feedback.populate('subject', 'courseCode name');

    res.status(201).json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/feedback/lecturer
// @desc    List feedback created by the logged-in lecturer (optionally by status)
//          e.g. /api/feedback/lecturer?status=Pending Validation
router.get('/lecturer', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const filter = { lecturer: req.user._id };
    if (req.query.status) filter.status = req.query.status;

    const feedback = await Feedback.find(filter)
      .populate('student', 'name username')
      .populate('subject', 'courseCode name')
      .sort({ createdAt: -1 });

    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/feedback/me
// @desc    UC003: List the logged-in student's released (Approved) feedback
router.get('/me', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can view their feedback' });
    }

    // Students only ever see feedback the lecturer has approved/released
    const feedback = await Feedback.find({ student: req.user._id, status: 'Approved' })
      .populate('subject', 'courseCode name')
      .populate('lecturer', 'name')
      .sort({ createdAt: -1 });

    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Error to retrieve feedback', error: error.message });
  }
});

// @route   PUT /api/feedback/:id/read
// @desc    UC003: Mark a feedback as read upon viewing (Student)
router.put('/:id/read', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });

    // A student can only read their own feedback
    if (feedback.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (!feedback.isRead) {
      feedback.isRead = true;
      await feedback.save();
    }

    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   PUT /api/feedback/:id/validate
// @desc    UC004: Approve / edit / reject a pending feedback (Lecturer)
//          body: { action: 'approve' | 'edit' | 'reject', content? }
router.put('/:id/validate', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can validate feedback' });
    }

    const { action, content } = req.body;
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) return res.status(404).json({ message: 'Feedback not found' });

    if (feedback.lecturer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You can only validate your own feedback' });
    }

    if (action === 'approve') {
      feedback.status = 'Approved';
    } else if (action === 'edit') {
      // AF1: lecturer edits the generated feedback, then it is approved
      if (!content || !content.trim()) {
        return res.status(400).json({ message: 'Edited feedback content cannot be empty' });
      }
      feedback.content = content.trim();
      feedback.edited = true;
      feedback.status = 'Approved';
    } else if (action === 'reject') {
      // AF2: lecturer rejects the generated feedback
      feedback.status = 'Rejected';
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }

    await feedback.save();
    await feedback.populate('student', 'name username');
    await feedback.populate('subject', 'courseCode name');

    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;
