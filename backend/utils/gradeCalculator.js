/**
 * Standard University Grading Scale
 * You can adjust these thresholds to match your specific university's system.
 */
const getGradeAndGPA = (percentage) => {
  if (percentage >= 90) return { grade: 'A+', gpa: 4.00 };
  if (percentage >= 80) return { grade: 'A',  gpa: 4.00 };
  if (percentage >= 75) return { grade: 'A-', gpa: 3.67 };
  if (percentage >= 70) return { grade: 'B+', gpa: 3.33 };
  if (percentage >= 65) return { grade: 'B',  gpa: 3.00 };
  if (percentage >= 60) return { grade: 'B-', gpa: 2.67 };
  if (percentage >= 55) return { grade: 'C+', gpa: 2.33 };
  if (percentage >= 50) return { grade: 'C',  gpa: 2.00 };
  if (percentage >= 45) return { grade: 'D',  gpa: 1.00 };
  return { grade: 'E', gpa: 0.00 }; // Fail
};

/**
 * Calculates a student's current standing in a specific subject.
 * * @param {Array} submissions - The student's graded submissions for this subject
 * @param {Array} allAssessments - All assessments that exist for this subject
 * @returns {Object} { currentPercentage, letterGrade, gpa }
 */
const calculateSubjectPerformance = (submissions, allAssessments) => {
  let earnedWeightedScore = 0;
  let totalAttemptedWeight = 0; // Tracks the weight of tasks the student has actually done

  // 1. Calculate the weighted score from their submissions
  submissions.forEach(sub => {
    // We need to match the submission to its original assessment to get the weightage
    const assessment = allAssessments.find(a => a._id.toString() === sub.assessment.toString() || a._id.toString() === sub.assessment._id.toString());
    
    if (assessment && sub.score !== null) {
      const weight = assessment.weightage || 0;
      const maxScore = sub.maxScore || 100;
      
      // Math: (Score / MaxScore) * Weightage
      // Example: Scored 40/50 on a test worth 20%. -> (40/50) * 20 = 16% earned.
      const weightedContribution = (sub.score / maxScore) * weight;
      
      earnedWeightedScore += weightedContribution;
      totalAttemptedWeight += weight;
    }
  });

  // If they haven't been graded for anything yet, return 0s
  if (totalAttemptedWeight === 0) {
    return { currentPercentage: 0, letterGrade: 'N/A', gpa: 0.00, totalAttemptedWeight: 0 };
  }

  // 2. Calculate their CURRENT standing based strictly on what has been graded so far.
  // E.g., If they earned 16% out of a possible 20% evaluated so far, they currently have an 80% (A).
  const currentPercentage = Math.round((earnedWeightedScore / totalAttemptedWeight) * 100);

  // 3. Translate that percentage into a Letter Grade and GPA
  const { grade, gpa } = getGradeAndGPA(currentPercentage);

  return {
    currentPercentage,
    letterGrade: grade,
    gpa: gpa,
    totalAttemptedWeight // Helpful to show "Graded so far: 20% of course"
  };
};

module.exports = {
  getGradeAndGPA,
  calculateSubjectPerformance
};