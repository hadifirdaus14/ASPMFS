/**
 * studyRecommender.js  (UC002: View Study Recommendation)
 * --------------------------------------------------------------------------
 * Acts as the "analytics engine" that turns a student's performance data into
 * a personalized study strategy.
 *
 *  - generateRecommendations(analysis): NF — uses the Groq LLM to produce a
 *    tailored study plan from the student's real performance analytics.
 *  - getBasicTips(): AF1 — rule-based, generic-but-relevant fallback used when
 *    there is not enough graded data to personalize.
 *
 * The route layer decides which path to take and handles the EF flows.
 * --------------------------------------------------------------------------
 */

const Groq = require('groq-sdk');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// AF1: Insufficient data → generic but relevant study tips (no AI needed)
const getBasicTips = () => ({
  mode: 'basic',
  overallSummary:
    "There isn't enough graded work yet to build a fully personalized plan. " +
    'Here are proven study strategies to help you start strong.',
  focusAreas: ['Building consistent study habits', 'Completing every assessment on time'],
  studyStrategies: [
    { title: 'Study in spaced sessions', detail: 'Review material in short sessions across several days rather than cramming the night before.' },
    { title: 'Practice active recall', detail: 'Close your notes and try to explain the topic from memory, then check what you missed.' },
    { title: 'Submit every assessment', detail: 'Even an imperfect submission earns marks and gives you feedback to improve from.' },
    { title: 'Act on feedback', detail: 'Read the feedback on each graded task and apply it directly to your next submission.' }
  ],
  subjectAdvice: []
});

// NF: Personalized recommendations generated from real performance analytics
const generateRecommendations = async (analysis) => {
  const systemPrompt = `
    You are a supportive university academic advisor. You are given a JSON summary of ONE
    student's performance analytics across their enrolled subjects (grades, percentages,
    per-assessment scores, completion counts).

    Analyze the data to identify the student's strengths, weak areas, and learning patterns,
    then produce a personalized, actionable study strategy. Be encouraging and specific —
    reference the actual subjects and scores where helpful.

    Respond with a VALID JSON object ONLY (no markdown), with exactly these keys:
    "overallSummary": A 2-3 sentence summary of the student's current academic standing.
    "focusAreas": An array of 2-4 short strings naming the subjects or topics that need the most attention.
    "studyStrategies": An array of 3-5 objects, each { "title": short actionable strategy, "detail": one-sentence explanation }.
    "subjectAdvice": An array with one object per subject, each { "courseCode": string, "status": one of "Strong"/"Average"/"Needs Improvement", "advice": one tailored sentence }.
  `;

  const chatCompletion = await groq.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Student performance analytics:\n\n${JSON.stringify(analysis, null, 2)}` }
    ],
    model: 'llama-3.1-8b-instant',
    temperature: 0, // deterministic output for a given set of marks
    response_format: { type: 'json_object' }
  });

  const parsed = JSON.parse(chatCompletion.choices[0].message.content);
  return { mode: 'personalized', ...parsed };
};

module.exports = { generateRecommendations, getBasicTips };
