const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Submission = require('../models/Submission');
const Assessment = require('../models/Assessment');
const Subject = require('../models/Subject');
const Recommendation = require('../models/Recommendation');
const { protect } = require('../middleware/authMiddleware');
const { calculateSubjectPerformance } = require('../utils/gradeCalculator');
const { predictRisk, buildFeatures } = require('../utils/riskModel');
const { generateRecommendations, getBasicTips } = require('../utils/studyRecommender');

// @route   GET /api/performance/student/me
// @desc    Get performance analytics for the logged-in student (UC001)
router.get('/student/me', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can view personal performance' });
    }

    // 1. Find all subjects the student is enrolled in
    const enrolledSubjects = await Subject.find({ students: req.user._id });

    if (enrolledSubjects.length === 0) {
      return res.json({ message: 'Not enrolled in any subjects.', performanceData: [] });
    }

    const performanceData = [];

    // 2. Loop through each subject to calculate grades dynamically
    for (let subject of enrolledSubjects) {
      // Get all assessments for this subject to know the weightages
      const allAssessments = await Assessment.find({ subject: subject._id });
      
      // Get student's validated submissions for this subject
      // (only lecturer-validated marks count toward grades)
      const assessmentIds = allAssessments.map(a => a._id);
      const submissions = await Submission.find({
        student: req.user._id,
        assessment: { $in: assessmentIds },
        score: { $ne: null },
        status: 'Validated'
      });

      // 🔥 Send the data into our grading engine!
      const stats = calculateSubjectPerformance(submissions, allAssessments);

      performanceData.push({
        subjectId: subject._id,
        courseCode: subject.courseCode,
        subjectName: subject.name,
        stats: stats,
        gradedTasksCount: submissions.length,
        totalTasksCount: allAssessments.length
      });
    }

    res.json({ performanceData });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/performance/recommendations/me
// @desc    Generate a personalized study strategy for the logged-in student (UC002)
router.get('/recommendations/me', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Student') {
      return res.status(403).json({ message: 'Only students can view study recommendations' });
    }

    // 1. Retrieve the student's performance data across all enrolled subjects
    const enrolledSubjects = await Subject.find({ students: req.user._id });

    let gradedCount = 0;
    const subjectsAnalysis = [];
    const signatureParts = []; // fingerprint of the marks (to detect changes)

    for (let subject of enrolledSubjects) {
      const allAssessments = await Assessment.find({ subject: subject._id });
      const assessmentIds = allAssessments.map(a => a._id);
      const submissions = await Submission.find({
        student: req.user._id,
        assessment: { $in: assessmentIds },
        score: { $ne: null },
        status: 'Validated'
      });

      gradedCount += submissions.length;

      // Record each graded mark so the signature changes if any mark is
      // added, removed, or edited.
      submissions.forEach(sub => {
        signatureParts.push(`${sub.assessment}:${sub.score}:${sub.maxScore}`);
      });

      const stats = calculateSubjectPerformance(submissions, allAssessments);

      // Per-assessment breakdown so the engine can spot weak vs strong areas
      const assessmentBreakdown = submissions.map(sub => {
        const a = allAssessments.find(x => x._id.toString() === sub.assessment.toString());
        return {
          title: a ? a.title : 'Assessment',
          type: a ? a.assessmentType : 'Unknown',
          scorePercent: Math.round((sub.score / (sub.maxScore || 100)) * 100)
        };
      });

      subjectsAnalysis.push({
        courseCode: subject.courseCode,
        subjectName: subject.name,
        currentPercentage: stats.currentPercentage,
        letterGrade: stats.letterGrade,
        gpa: stats.gpa,
        gradedTasks: submissions.length,
        totalTasks: allAssessments.length,
        assessmentBreakdown
      });
    }

    // EF2: No performance data available
    if (gradedCount === 0) {
      return res.status(404).json({ message: 'Error to retrieve performance data' });
    }

    // AF1: Insufficient data for meaningful personalization → basic tips
    if (gradedCount < 3) {
      return res.json({ recommendations: getBasicTips() });
    }

    // Build a fingerprint of the current marks. The recommendation is cached
    // and only regenerated when this signature changes (i.e. marks change).
    const signature = crypto
      .createHash('md5')
      .update(signatureParts.sort().join('|'))
      .digest('hex');

    // Return the cached recommendation if the student's marks are unchanged
    const cached = await Recommendation.findOne({ student: req.user._id });
    if (cached && cached.signature === signature) {
      return res.json({ recommendations: cached.data });
    }

    // NF: Marks changed (or first time) → regenerate via the analytics engine
    try {
      const recommendations = await generateRecommendations({ subjects: subjectsAnalysis });

      // Enrich each subject's advice with the real subject name (the AI only
      // returns the course code) so students can identify the subject easily.
      if (Array.isArray(recommendations.subjectAdvice)) {
        recommendations.subjectAdvice = recommendations.subjectAdvice.map(advice => {
          const match = subjectsAnalysis.find(s => s.courseCode === advice.courseCode);
          return { ...advice, subjectName: match ? match.subjectName : '' };
        });
      }

      // Persist so it stays stable until the marks change again
      await Recommendation.findOneAndUpdate(
        { student: req.user._id },
        { signature, data: recommendations },
        { upsert: true, new: true }
      );

      return res.json({ recommendations });
    } catch (aiError) {
      // EF1: Analytics engine failure — log for administrator attention
      console.error('🔥 STUDY RECOMMENDATION ENGINE ERROR:', aiError);
      return res.status(500).json({ message: 'Fail to generate personalized recommendations' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   GET /api/performance/subject/:subjectId
// @desc    Get class performance analytics for a specific subject (Lecturer UC001 & UC012)
router.get('/subject/:subjectId', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Lecturer') return res.status(403).json({ message: 'Not authorized' });

    const subjectId = req.params.subjectId;
    const subject = await Subject.findById(subjectId).populate('students', 'name email');
    if (!subject) return res.status(404).json({ message: 'Subject not found' });

    const allAssessments = await Assessment.find({ subject: subjectId });
    const assessmentIds = allAssessments.map(a => a._id);
    // Only validated marks count toward class analytics, graphs and risk prediction
    const allSubmissions = await Submission.find({
      assessment: { $in: assessmentIds },
      score: { $ne: null },
      status: 'Validated'
    });

    const studentPerformance = [];
    let classTotalPercentage = 0;
    let studentsWithGrades = 0;

    // 1. Calculate Individual Student Grades + ML risk prediction
    for (let student of subject.students) {
      const studentSubs = allSubmissions.filter(sub => sub.student.toString() === student._id.toString());
      const stats = calculateSubjectPerformance(studentSubs, allAssessments);

      if (stats.totalAttemptedWeight > 0) {
        // Predictive analysis: forecast P(fail) from behavioural features
        const features = buildFeatures(studentSubs, allAssessments.length, stats.currentPercentage);
        const prediction = features ? predictRisk(features) : null;

        studentPerformance.push({
          studentId: student._id,
          name: student.name,
          email: student.email,
          stats,
          prediction
        });
        classTotalPercentage += stats.currentPercentage;
        studentsWithGrades++;
      }
    }

    const classAverage = studentsWithGrades > 0 ? Math.round(classTotalPercentage / studentsWithGrades) : 0;

    // 2. Generate Assessment Graph Data (High, Avg, Low)
    const assessmentGraphData = allAssessments.map(assessment => {
      const subsForThisTask = allSubmissions.filter(s => s.assessment.toString() === assessment._id.toString());
      
      if (subsForThisTask.length === 0) {
        return { title: assessment.title, high: 0, avg: 0, low: 0, submissionsCount: 0 };
      }

      // Convert scores to percentages for fair comparison
      const percentages = subsForThisTask.map(s => Math.round((s.score / (s.maxScore || 100)) * 100));
      
      return {
        title: assessment.title,
        high: Math.max(...percentages),
        low: Math.min(...percentages),
        avg: Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length),
        submissionsCount: percentages.length
      };
    });

    // 3. Categorize Students
    const sortedStudents = studentPerformance.sort((a, b) => b.stats.currentPercentage - a.stats.currentPercentage);
    const topPerformers = sortedStudents.filter(s => s.stats.currentPercentage >= 80); // A and A-

    // Legacy threshold list (kept for backward compatibility)
    const atRiskStudents = sortedStudents.filter(s => s.stats.currentPercentage < 50);

    // ML PREDICTION: students forecast as Medium/High risk of failing,
    // ranked by predicted probability (highest risk first).
    const predictedAtRisk = studentPerformance
      .filter(s => s.prediction && s.prediction.riskLevel !== 'Low')
      .sort((a, b) => b.prediction.probability - a.prediction.probability);

    res.json({
      courseCode: subject.courseCode,
      subjectName: subject.name,
      classAverage,
      assessmentGraphData,
      topPerformers,
      atRiskStudents,
      predictedAtRisk
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;