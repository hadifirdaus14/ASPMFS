const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const { protect } = require('../middleware/authMiddleware');

// @route   GET /api/subjects/all
// @desc    Get ALL subjects for the course catalog
// MUST BE ABOVE /:id ROUTES
router.get('/all', protect, async (req, res) => {
  try {
    const subjects = await Subject.find({}).populate('lecturer', 'name'); 
    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   POST /api/subjects
// @desc    Create a new subject (Admin Only)
router.post('/', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Only admins can create subjects' });
    }

    const { courseCode, name, lecturerId } = req.body;

    const subject = await Subject.create({
      courseCode,
      name,
      lecturer: lecturerId, 
      students: [] // Always start empty!
    });

    res.status(201).json(subject);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/subjects
// @desc    Get a list of subjects specific to the logged-in user
router.get('/', protect, async (req, res) => {
  try {
    let subjects;
    
    if (req.user.role === 'Lecturer') {
      // Show only subjects this lecturer teaches
      subjects = await Subject.find({ lecturer: req.user._id });
    } else if (req.user.role === 'Student') {
      // 🔥 FIX: Show ONLY subjects where this student's ID is in the students array
      subjects = await Subject.find({ students: req.user._id }).populate('lecturer', 'name email'); 
    } else {
      // Admins see everything
      subjects = await Subject.find({}).populate('lecturer', 'name email'); 
    }

    res.json(subjects);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/subjects/:id/students
// @desc    Get the list of students enrolled in a subject (Lecturer)
router.get('/:id/students', protect, async (req, res) => {
  try {
    if (req.user.role === 'Student') {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const subject = await Subject.findById(req.params.id).populate('students', 'name username email');
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    res.json(subject.students);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   POST /api/subjects/:id/enroll
// @desc    Enroll a student into a subject
router.post('/:id/enroll', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can enroll in courses.' });
    }

    const subject = await Subject.findById(req.params.id);
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    // 🔥 FIX: Changed studentIds to students (matching your Schema)
    if (subject.students.includes(req.user._id)) {
      return res.status(400).json({ message: 'You are already enrolled in this course.' });
    }

    // 🔥 FIX: Changed studentIds to students
    subject.students.push(req.user._id);
    await subject.save();

    res.json({ message: 'Successfully enrolled!', subject });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;