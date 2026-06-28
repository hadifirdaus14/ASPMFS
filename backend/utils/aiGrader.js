const Groq = require('groq-sdk');

// Initialize Groq using the key from your .env file
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ✨ NEW: Added 'questionText' to the parameters
const gradeSubmission = async (studentText, taskTitle, taskDescription, questionText, rubricText) => {
  
  // ✨ NEW: Upgraded prompt to seamlessly handle both Code and Essays
  const systemPrompt = `
    You are an expert university professor, a senior software engineer, and a strict grader. 
    You are grading an assignment titled: "${taskTitle}".
    Description: "${taskDescription}"
    
    EXAM / ASSIGNMENT QUESTIONS:
    "${questionText ? questionText : 'N/A'}"
    
    CRITICAL GRADING RUBRIC / ANSWER SCHEME:
    "${rubricText}"
    
    INSTRUCTIONS:
    Read the student's submission carefully. 
    - If it is CODE: Evaluate syntax, logical accuracy, edge cases, and time/space efficiency alongside the rubric.
    - If it is an ESSAY: Evaluate comprehension, structure, grammar, and accuracy alongside the rubric.
    
    You MUST respond with a valid JSON object ONLY. Do not include markdown formatting outside of the JSON.
    The JSON must have exactly four keys:
    "score": The numerical score the student earned based strictly on the rubric.
    "maxScore": The total maximum possible marks defined in the rubric. (If the rubric does not state a total, default to 100).
    "lecturerNotes": A short 2-sentence summary of the overall performance. Explicitly mention syntax/logic bugs if it is code.
    "aiBreakdown": A detailed, formatted string explaining exactly how the score was calculated based on the rubric. Use bullet points (using hyphens -).
  `;
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Student Submission:\n\n${studentText}` }
      ],
      model: 'llama-3.1-8b-instant', 
      temperature: 0.1, // Lowered slightly so it is extremely precise with grading code
      response_format: { type: 'json_object' } 
    });

    const aiResponse = chatCompletion.choices[0].message.content;
    const gradedData = JSON.parse(aiResponse); 

    return gradedData; 
  } catch (error) {
    throw new Error(`AI Grading failed: ${error.message}`);
  }
};

module.exports = { gradeSubmission };