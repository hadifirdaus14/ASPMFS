/**
 * feedbackGenerator.js  (UC005: Generate Feedback)
 * --------------------------------------------------------------------------
 * Uses the Groq LLM to draft personalized academic feedback for ONE student
 * in ONE subject, based on their assessment marks and performance summary.
 * The route layer saves the result as a "Pending Validation" draft that the
 * lecturer later approves, edits, or rejects (UC004).
 * --------------------------------------------------------------------------
 */

const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

/**
 * @param {Object} analysis  { studentName, courseCode, subjectName,
 *                             currentPercentage, letterGrade,
 *                             assessmentBreakdown: [{title, type, scorePercent}] }
 * @returns {String} a 2-3 paragraph feedback message addressed to the student
 */
const generateStudentFeedback = async (analysis) => {
  const systemPrompt = `
    You are an experienced, supportive university lecturer writing personalized academic
    feedback for ONE student in ONE subject. You are given the student's performance data
    as JSON (overall standing and per-assessment scores).

    Write constructive, encouraging feedback addressed directly to the student ("you").
    - Open by acknowledging their overall standing.
    - Highlight specific strengths (reference the assessments they did well in).
    - Point out specific areas to improve (reference the assessments they scored low in).
    - End with a short, motivating call to action.

    Keep it to 2-3 short paragraphs of plain prose. Do NOT use markdown, headings, bullet
    points, or JSON — return ONLY the feedback message text.
  `;

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Student performance data:\n\n${JSON.stringify(analysis, null, 2)}` }
    ],
    model: 'llama-3.1-8b-instant',
    temperature: 0.5
  });

  return chatCompletion.choices[0].message.content.trim();
};

module.exports = { generateStudentFeedback };
