const express = require('express');
const router = express.Router();
const multer = require('multer');
const Assessment = require('../models/Assessment');
const { protect } = require('../middleware/authMiddleware');

// --- MULTER CONFIGURATION ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, 'uploads/'); },
  filename: function (req, file, cb) { cb(null, `rubric-${Date.now()}-${file.originalname}`); }
});
const upload = multer({ storage: storage });

// @route   POST /api/assessments/task
// @desc    Create a File-Upload Assessment (with Rubric, Questions, File Types & Weightage)
router.post(
  '/task', 
  protect, 
  upload.fields([
    { name: 'rubricFile', maxCount: 1 }, 
    { name: 'questionFile', maxCount: 1 }
  ]), 
  async (req, res) => {
    try {
      if (req.user.role === 'Student') {
        return res.status(403).json({ message: 'Not authorized to create assessments' });
      }

      // 🔥 EXTRACTED: weightage added here
      const { title, description, subjectId, dueDate, allowedFileTypes, weightage } = req.body;

      // Extract both files from req.files
      const rubricFileUrl = req.files && req.files['rubricFile'] 
        ? req.files['rubricFile'][0].path.replace(/\\/g, '/') 
        : null;
        
      const questionFileUrl = req.files && req.files['questionFile'] 
        ? req.files['questionFile'][0].path.replace(/\\/g, '/') 
        : null;

      const assessment = await Assessment.create({
        title,
        description,
        subject: subjectId,
        dueDate,
        assessmentType: 'File',
        allowedFileTypes: allowedFileTypes || '.pdf, .docx', 
        weightage: weightage ? Number(weightage) : 10, // 🔥 SAVED: Uses default 10 if blank
        rubricFileUrl,
        questionFileUrl,
        createdBy: req.user._id
      });

      res.status(201).json(assessment);
    } catch (error) {
      res.status(500).json({ message: 'Server Error', error: error.message });
    }
  }
);

// @route   POST /api/assessments/quiz
// @desc    Create a multiple-choice Quiz assessment (with Weightage)
router.post('/quiz', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') return res.status(403).json({ message: 'Not authorized' });

    // 🔥 EXTRACTED: weightage added here
    const { title, description, subjectId, dueDate, timeLimit, questions, weightage } = req.body;

    if (!questions || questions.length === 0) {
      return res.status(400).json({ message: 'Quiz must have at least one question.' });
    }

    const assessment = await Assessment.create({
      title,
      description,
      subject: subjectId,
      dueDate,
      assessmentType: 'Quiz',
      timeLimit,
      weightage: weightage ? Number(weightage) : 10, // 🔥 SAVED: Uses default 10 if blank
      questions
    });

    res.status(201).json(assessment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   POST /api/assessments/manual
// @desc    Create a Manual (physically-marked) assessment, e.g. Midterm Test / Final Exam.
//          No file uploads or questions — the lecturer keys in marks later.
router.post('/manual', protect, async (req, res) => {
  try {
    if (req.user.role === 'Student') {
      return res.status(403).json({ message: 'Not authorized to create assessments' });
    }

    const { title, description, subjectId, dueDate, weightage, maxMarks } = req.body;

    const assessment = await Assessment.create({
      title,
      description,
      subject: subjectId,
      dueDate,
      assessmentType: 'Manual',
      weightage: weightage ? Number(weightage) : 10,
      maxMarks: maxMarks ? Number(maxMarks) : 100,
      createdBy: req.user._id
    });

    res.status(201).json(assessment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   PUT /api/assessments/manual/:id
// @desc    Update an existing Manual assessment
router.put('/manual/:id', protect, async (req, res) => {
  try {
    if (req.user.role === 'Student') return res.status(403).json({ message: 'Not authorized' });

    let assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    const { title, description, subjectId, dueDate, weightage, maxMarks } = req.body;

    if (title) assessment.title = title;
    if (description !== undefined) assessment.description = description;
    if (subjectId) assessment.subject = subjectId;
    if (dueDate) assessment.dueDate = dueDate;
    if (weightage !== undefined) assessment.weightage = Number(weightage);
    if (maxMarks !== undefined) assessment.maxMarks = Number(maxMarks);

    const updatedAssessment = await assessment.save();
    res.json(updatedAssessment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   PUT /api/assessments/task/:id
// @desc    Update an existing File Assessment
router.put(
  '/task/:id', 
  protect, 
  upload.fields([{ name: 'rubricFile', maxCount: 1 }, { name: 'questionFile', maxCount: 1 }]), 
  async (req, res) => {
    try {
      if (req.user.role === 'Student') return res.status(403).json({ message: 'Not authorized' });

      let assessment = await Assessment.findById(req.params.id);
      if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

      // 🔥 EXTRACTED: weightage added here
      const { title, description, subjectId, dueDate, allowedFileTypes, weightage } = req.body;

      // FORCE OVERWRITE: Update text fields explicitly
      if (title) assessment.title = title;
      if (description) assessment.description = description;
      if (subjectId) assessment.subject = subjectId;
      if (dueDate) assessment.dueDate = dueDate;
      
      if (allowedFileTypes !== undefined) {
        assessment.allowedFileTypes = allowedFileTypes;
      }

      // 🔥 OVERWRITE OVERRIDE: Update weightage if sent from form
      if (weightage !== undefined) {
        assessment.weightage = Number(weightage);
      }

      // Only overwrite files IF the lecturer actually uploaded new ones
      if (req.files && req.files['rubricFile']) {
        assessment.rubricFileUrl = req.files['rubricFile'][0].path.replace(/\\/g, '/');
      }
      if (req.files && req.files['questionFile']) {
        assessment.questionFileUrl = req.files['questionFile'][0].path.replace(/\\/g, '/');
      }

      const updatedAssessment = await assessment.save();
      res.json(updatedAssessment);
    } catch (error) {
      res.status(500).json({ message: 'Server Error', error: error.message });
    }
  }
);

// @route   PUT /api/assessments/quiz/:id
// @desc    Update an existing Quiz Assessment
router.put('/quiz/:id', protect, async (req, res) => {
  try {
    if (req.user.role === 'Student') return res.status(403).json({ message: 'Not authorized' });

    let assessment = await Assessment.findById(req.params.id);
    if (!assessment) return res.status(404).json({ message: 'Assessment not found' });

    // 🔥 EXTRACTED: weightage added here
    const { title, description, subjectId, dueDate, timeLimit, questions, weightage } = req.body;

    assessment.title = title || assessment.title;
    assessment.description = description || assessment.description;
    assessment.subject = subjectId || assessment.subject;
    assessment.dueDate = dueDate || assessment.dueDate;
    assessment.timeLimit = timeLimit || assessment.timeLimit;
    assessment.questions = questions || assessment.questions;
    
    // 🔥 OVERWRITE OVERRIDE: Update weightage explicitly if sent from form
    if (weightage !== undefined) {
      assessment.weightage = Number(weightage);
    }

    const updatedAssessment = await assessment.save();
    res.json(updatedAssessment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/assessments/subject/:subjectId
router.get('/subject/:subjectId', protect, async (req, res) => {
  try {
    const assessments = await Assessment.find({ subject: req.params.subjectId });
    res.json(assessments);
  } catch (error) { res.status(500).json({ message: 'Server Error' }); }
});

// @route   DELETE /api/assessments/:id
// @desc    Delete an assessment
router.delete('/:id', protect, async (req, res) => {
  try {
    if (req.user.role === 'Student') {
      return res.status(403).json({ message: 'Not authorized to delete assessments' });
    }

    const assessment = await Assessment.findById(req.params.id);
    if (!assessment) {
      return res.status(404).json({ message: 'Assessment not found' });
    }

    if (assessment.createdBy && assessment.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'You can only delete your own assessments.' });
    }

    await assessment.deleteOne();
    res.json({ message: 'Assessment removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;