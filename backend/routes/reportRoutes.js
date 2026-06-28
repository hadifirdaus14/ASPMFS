const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');
const Assessment = require('../models/Assessment');
const Submission = require('../models/Submission');
const { protect } = require('../middleware/authMiddleware');
const { calculateSubjectPerformance } = require('../utils/gradeCalculator');
const { streamPdf, streamExcel } = require('../utils/reportGenerator');

/**
 * Assembles a single student's performance report for a subject (UC006).
 * Returns null if the subject/student can't be found.
 * The returned object has `hasData: false` when the student has no graded work.
 */
async function assembleReport(subjectId, studentId, lecturerName) {
  const subject = await Subject.findById(subjectId).populate('students', 'name username email');
  if (!subject) return null;

  const student = subject.students.find(s => s._id.toString() === studentId.toString());
  if (!student) return null;

  const allAssessments = await Assessment.find({ subject: subjectId });
  const assessmentIds = allAssessments.map(a => a._id);

  // This student's graded submissions (for the per-assessment breakdown)
  const studentSubs = await Submission.find({
    student: studentId,
    assessment: { $in: assessmentIds },
    score: { $ne: null }
  });

  // Only lecturer-validated marks count toward the official summary figures
  const validatedSubs = studentSubs.filter(s => s.status === 'Validated');
  const stats = calculateSubjectPerformance(validatedSubs, allAssessments);

  // Per-assessment breakdown (includes ungraded ones so the report is complete)
  const subByAssessment = {};
  studentSubs.forEach(s => { subByAssessment[s.assessment.toString()] = s; });

  const assessments = allAssessments.map(a => {
    const sub = subByAssessment[a._id.toString()];
    const graded = !!sub;
    return {
      title: a.title,
      type: a.assessmentType,
      weightage: a.weightage,
      graded,
      score: graded ? sub.score : null,
      maxScore: graded ? (sub.maxScore || 100) : null,
      percentage: graded ? Math.round((sub.score / (sub.maxScore || 100)) * 100) : null,
      status: graded ? sub.status : 'Not Submitted'
    };
  });

  // Class average (for context) — only validated marks are counted
  const allSubs = await Submission.find({ assessment: { $in: assessmentIds }, score: { $ne: null }, status: 'Validated' });
  let classTotal = 0, counted = 0;
  subject.students.forEach(stu => {
    const subs = allSubs.filter(x => x.student.toString() === stu._id.toString());
    const st = calculateSubjectPerformance(subs, allAssessments);
    if (st.totalAttemptedWeight > 0) { classTotal += st.currentPercentage; counted++; }
  });
  const classAverage = counted > 0 ? Math.round(classTotal / counted) : 0;

  return {
    // Report figures are based on validated marks, so a student with only
    // pending marks has no counted performance yet.
    hasData: validatedSubs.length > 0,
    lecturerName: lecturerName || 'Lecturer',
    student: { name: student.name, username: student.username, email: student.email },
    subject: { courseCode: subject.courseCode, name: subject.name },
    summary: {
      currentPercentage: stats.currentPercentage,
      letterGrade: stats.letterGrade,
      gpa: stats.gpa,
      totalAttemptedWeight: stats.totalAttemptedWeight,
      gradedCount: validatedSubs.length,
      totalAssessments: allAssessments.length
    },
    classAverage,
    assessments
  };
}

// @route   GET /api/reports/student/:subjectId/:studentId
// @desc    UC006: View a student's performance report (JSON)
router.get('/student/:subjectId/:studentId', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Only lecturers can view student reports' });
    }
    const report = await assembleReport(req.params.subjectId, req.params.studentId, req.user.name);
    // EF1: Report cannot be generated (student/subject mismatch)
    if (!report) return res.status(404).json({ message: 'The report cannot be generated' });
    res.json(report);
  } catch (error) {
    res.status(500).json({ message: 'The report cannot be generated', error: error.message });
  }
});

// @route   GET /api/reports/student/:subjectId/:studentId/pdf
// @desc    UC007: Generate the report as a PDF download
router.get('/student/:subjectId/:studentId/pdf', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const report = await assembleReport(req.params.subjectId, req.params.studentId, req.user.name);
    if (!report) return res.status(404).json({ message: 'The report cannot be generated' });
    // AF2: Missing performance data
    if (!report.hasData) return res.status(400).json({ message: 'Missing performance data for this student' });

    streamPdf(res, report);
  } catch (error) {
    res.status(500).json({ message: 'Error generating PDF report', error: error.message });
  }
});

// @route   GET /api/reports/student/:subjectId/:studentId/excel
// @desc    UC007: Generate the report as an Excel download
router.get('/student/:subjectId/:studentId/excel', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const report = await assembleReport(req.params.subjectId, req.params.studentId, req.user.name);
    if (!report) return res.status(404).json({ message: 'The report cannot be generated' });
    if (!report.hasData) return res.status(400).json({ message: 'Missing performance data for this student' });

    await streamExcel(res, report);
  } catch (error) {
    res.status(500).json({ message: 'Error generating Excel report', error: error.message });
  }
});

module.exports = router;
