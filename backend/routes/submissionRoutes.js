const express = require('express');
const router = express.Router();
const multer = require('multer');
const Submission = require('../models/Submission');
const { protect } = require('../middleware/authMiddleware');
const Assessment = require('../models/Assessment');
const Subject = require('../models/Subject');
const { extractTextFromFile } = require('../utils/fileParser');
const { gradeSubmission } = require('../utils/aiGrader');

// --- MULTER CONFIGURATION ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});
const upload = multer({ storage: storage });

// @route   GET /api/submissions/task/:taskId
// @desc    Get all submissions for a specific task (Lecturer Only)
router.get('/task/:taskId', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can view submissions' });
    }

    // Find all submissions for this task, and attach the student's name and email
    const submissions = await Submission.find({ assessment: req.params.taskId })
      .populate('student', 'name email');

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/submissions/pending-validation
// @desc    UC010: List system-graded marks awaiting validation in the lecturer's subjects
router.get('/pending-validation', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can validate marks' });
    }

    // Subjects taught by this lecturer → their assessments
    const subjects = await Subject.find({ lecturer: req.user._id }).select('_id');
    const subjectIds = subjects.map(s => s._id);
    const assessments = await Assessment.find({ subject: { $in: subjectIds } }).select('_id');
    const assessmentIds = assessments.map(a => a._id);

    // Submissions auto-graded by the system and not yet validated
    const pending = await Submission.find({
      assessment: { $in: assessmentIds },
      status: 'System Graded'
    })
      .populate('student', 'name username')
      .populate({
        path: 'assessment',
        select: 'title assessmentType weightage subject',
        populate: { path: 'subject', select: 'courseCode name' }
      })
      .sort({ createdAt: -1 });

    res.json(pending);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/submissions/me
// @desc    Get all submissions for the logged-in student
router.get('/me', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can view their own history' });
    }

    // Find submissions belonging to this student and populate the assessment details
    const submissions = await Submission.find({ student: req.user._id })
      .populate('assessment')
      .sort({ createdAt: -1 }); // Sort by newest first

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   POST /api/submissions/:assessmentId
// @desc    Submit a file for a specific assessment task (Students Only)
router.post('/:assessmentId', protect, upload.single('assessmentFile'), async (req, res) => {
  try {
    // Security Check
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can submit work' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    // Create the submission record
    const submission = await Submission.create({
      assessment: req.params.assessmentId, // Pulled directly from the URL
      student: req.user._id,               // Pulled securely from the JWT token
      submissionFileUrl: req.file.path,
      status: 'Submitted'
    });

    // UC014 (Grade Assessment): submitting a file automatically invokes AI grading
    // against the rubric. On success the mark is stored as "System Graded" (pending
    // the lecturer's validation). If there's no rubric or grading fails, it stays
    // "Submitted" and is flagged for manual grading by the lecturer.
    try {
      const assessment = await Assessment.findById(req.params.assessmentId);
      if (assessment && assessment.rubricFileUrl) {
        const studentText = await extractTextFromFile(submission.submissionFileUrl);
        const rubricText = await extractTextFromFile(assessment.rubricFileUrl);
        let questionText = 'No specific questions provided.';
        if (assessment.questionFileUrl) {
          questionText = await extractTextFromFile(assessment.questionFileUrl);
        }

        const graded = await gradeSubmission(
          studentText,
          assessment.title,
          assessment.description,
          questionText,
          rubricText
        );

        submission.score = graded.score;
        submission.maxScore = graded.maxScore;
        submission.lecturerNotes = graded.lecturerNotes;
        submission.aiBreakdown = graded.aiBreakdown;
        submission.status = 'System Graded'; // now awaiting lecturer validation
        await submission.save();
      }
    } catch (gradeErr) {
      // EF: grading failed → leave as "Submitted" for manual grading
      console.error('🔥 Auto-grade on submit failed (left for manual grading):', gradeErr.message);
    }

    res.status(201).json({
      message: 'Work submitted successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   POST /api/submissions/:id/quiz
// @desc    Submit and auto-grade a Quiz (Student Only)
router.post('/:id/quiz', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can take quizzes.' });
    }

    const { answers } = req.body; 
    
    // 1. Fetch the Quiz Assessment to get the Answer Key
    const assessment = await Assessment.findById(req.params.id);
    if (!assessment || assessment.assessmentType !== 'Quiz') {
      return res.status(404).json({ message: 'Quiz not found' });
    }

    // 2. Auto-Grade the Quiz
    let correctCount = 0;
    const totalQuestions = assessment.questions.length;

    assessment.questions.forEach((question, index) => {
      // Did the student answer this specific question correctly?
      if (answers[index] === question.correctAnswerIndex) {
        correctCount++;
      }
    });

    // Calculate percentage score (rounded to 2 decimal places)
    const finalScore = Math.round((correctCount / totalQuestions) * 100);

    // 3. Save the Submission
    // Quizzes are graded objectively against an answer key, so they need no
    // lecturer validation — mark them Validated immediately so the student
    // sees the score right away and it counts toward analytics.
    const submission = await Submission.create({
      assessment: assessment._id,
      student: req.user._id,
      submissionFileUrl: 'Quiz_Submitted_Online',
      score: correctCount,
      maxScore: totalQuestions,
      status: 'Validated',
      lecturerNotes: `Auto-graded multiple choice quiz. Scored ${correctCount} out of ${totalQuestions}.`
    });

    // Populate the assessment title before sending it back to React
    await submission.populate('assessment', 'title');

    res.status(201).json({ message: 'Quiz graded successfully!', submission });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/submissions/manual/:assessmentId/roster
// @desc    Get the full class roster for a Manual assessment, with each student's
//          already-entered mark (if any). Lets the lecturer key in physical marks.
router.get('/manual/:assessmentId/roster', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can enter marks' });
    }

    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment || assessment.assessmentType !== 'Manual') {
      return res.status(404).json({ message: 'Manual assessment not found' });
    }

    // Get every student enrolled in the assessment's subject
    const subject = await Subject.findById(assessment.subject).populate('students', 'name username email');
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    // Pull existing marks for this assessment so we can pre-fill the roster
    const existing = await Submission.find({ assessment: assessment._id });
    const scoreByStudent = {};
    existing.forEach(sub => { scoreByStudent[sub.student.toString()] = sub; });

    const roster = subject.students.map(student => {
      const sub = scoreByStudent[student._id.toString()];
      return {
        studentId: student._id,
        name: student.name,
        username: student.username,
        email: student.email,
        submissionId: sub ? sub._id : null,
        score: sub ? sub.score : null,
        lecturerNotes: sub ? sub.lecturerNotes : '',
        status: sub ? sub.status : 'Not Entered'
      };
    });

    res.json({
      assessmentTitle: assessment.title,
      maxMarks: assessment.maxMarks || 100,
      weightage: assessment.weightage,
      roster
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   POST /api/submissions/manual/:assessmentId
// @desc    Save (create or update) a single student's physical mark for a Manual assessment
router.post('/manual/:assessmentId', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can enter marks' });
    }

    const { studentId, score, lecturerNotes } = req.body;
    if (!studentId) return res.status(400).json({ message: 'Student is required' });

    const assessment = await Assessment.findById(req.params.assessmentId);
    if (!assessment || assessment.assessmentType !== 'Manual') {
      return res.status(404).json({ message: 'Manual assessment not found' });
    }

    const maxScore = assessment.maxMarks || 100;
    const numericScore = score === '' || score === null || score === undefined ? null : Number(score);

    if (numericScore !== null && (numericScore < 0 || numericScore > maxScore)) {
      return res.status(400).json({ message: `Score must be between 0 and ${maxScore}.` });
    }

    // Upsert: one mark per student per assessment
    let submission = await Submission.findOne({ assessment: assessment._id, student: studentId });

    if (submission) {
      submission.score = numericScore;
      submission.maxScore = maxScore;
      submission.lecturerNotes = lecturerNotes || '';
      submission.status = 'Validated';
      submission.submissionFileUrl = 'Manual_Entry';
      await submission.save();
    } else {
      submission = await Submission.create({
        assessment: assessment._id,
        student: studentId,
        submissionFileUrl: 'Manual_Entry',
        score: numericScore,
        maxScore,
        status: 'Validated',
        lecturerNotes: lecturerNotes || ''
      });
    }

    res.status(201).json({ message: 'Mark saved successfully', submission });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   PUT /api/submissions/:id/validate
// @desc    UC010: Approve (or adjust then approve) a system-generated mark (Lecturer)
//          body: { score? }  — if score is provided it overrides the mark (AF1)
router.put('/:id/validate', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can validate marks' });
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    const { score } = req.body;

    // AF1: Marks need adjustment — lecturer edits the mark before validating
    if (score !== undefined && score !== null && score !== '') {
      const numericScore = Number(score);
      const maxScore = submission.maxScore || 100;
      if (isNaN(numericScore) || numericScore < 0 || numericScore > maxScore) {
        return res.status(400).json({ message: `Score must be between 0 and ${maxScore}.` });
      }
      submission.score = numericScore;
    }

    // NF: approve the mark → status becomes Validated
    submission.status = 'Validated';
    await submission.save();

    await submission.populate('student', 'name username');
    res.json({ message: 'Mark validated successfully', submission });
  } catch (error) {
    // EF1: Failure to save
    res.status(500).json({ message: 'Failed to save. Please try again.', error: error.message });
  }
});

// @route   PUT /api/submissions/:id/grade
// @desc    Auto-grade a submission using Groq AI (Lecturer Only)
router.put('/:id/grade', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') return res.status(403).json({ message: 'Not authorized' });

    const submission = await Submission.findById(req.params.id).populate('assessment');
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    // 1. Extract text from the STUDENT'S file
    const studentText = await extractTextFromFile(submission.submissionFileUrl);

    // 2. Extract text from the LECTURER'S RUBRIC file
    const rubricText = await extractTextFromFile(submission.assessment.rubricFileUrl);

    // 3. 🔥 FIX: Extract text from the LECTURER'S QUESTION file (if they uploaded one)
    let questionText = "No specific questions provided.";
    if (submission.assessment.questionFileUrl) {
      questionText = await extractTextFromFile(submission.assessment.questionFileUrl);
    }

    // 4. Send all blocks of text to Groq (Now including questionText)
    const gradedResult = await gradeSubmission(
      studentText, 
      submission.assessment.title, 
      submission.assessment.description,
      questionText, // 🔥 Added question context for the AI!
      rubricText 
    );

    // 5. Save the results
    submission.score = gradedResult.score;
    submission.maxScore = gradedResult.maxScore;
    submission.lecturerNotes = gradedResult.lecturerNotes;
    submission.aiBreakdown = gradedResult.aiBreakdown;
    submission.status = 'System Graded';

    await submission.save();
    res.json({ message: 'Grading complete', submission });

  } catch (error) {
    console.error('🔥 AI GRADING FATAL ERROR:', error); 
    res.status(500).json({ message: 'Grading Error', error: error.message });
  }
});

// @route   PUT /api/submissions/:id/grade-manual
// @desc    Manually grade a submission (Lecturer Only)
router.put('/:id/grade-manual', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can grade submissions' });
    }

    const { score, lecturerNotes } = req.body;

    const submission = await Submission.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    // Update with manual inputs
    submission.score = score;
    submission.lecturerNotes = lecturerNotes;
    // 🔥 FIX: Removed the code that caused the ReferenceError Crash!
    submission.status = 'Validated'; // Marks it as officially graded by a human

    await submission.save();

    res.json({
      message: 'Manual grading saved successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;