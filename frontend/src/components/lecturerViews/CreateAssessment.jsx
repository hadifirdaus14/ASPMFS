import React from 'react';

const CreateAssessment = ({ 
  subjects, handleCreateAssessment, taskSubjectId, setTaskSubjectId, 
  assessmentType, setAssessmentType, taskTitle, setTaskTitle, 
  taskDescription, setTaskDescription, taskDueDate, setTaskDueDate, 
  taskWeightage, setTaskWeightage, // <-- NEW PROPS HERE
  taskMaxMarks, setTaskMaxMarks, // <-- Manual (physical) assessment full marks
  setRubricFile, setQuestionFile, quizTimeLimit, setQuizTimeLimit, quizQuestions,
  removeQuestion, handleQuestionChange, handleOptionChange, addQuestion, 
  allowedFileTypes, setAllowedFileTypes, 
  isEditing, cancelEdit, 
  styles 
}) => {
  const currentDateTime = new Date().toISOString().slice(0, 16);

  return (
    <div>
      <h3 style={styles.sectionTitle}>{isEditing ? '✏️ Edit Assessment' : '📝 Assessment Builder'}</h3>
      {subjects.length === 0 ? <p style={{ color: '#ef4444' }}>An Admin must assign you to a Subject first.</p> : (
        <form onSubmit={handleCreateAssessment}>
          
          <div style={styles.panel}>
            <h4 style={styles.subTitle}>1. Core Details</h4>
            
            <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
              <div style={{ flex: 1 }}>
                <label style={styles.inputLabel}>Target Subject</label>
                <select value={taskSubjectId} onChange={(e) => setTaskSubjectId(e.target.value)} required style={styles.inputField}>
                  <option value="">-- Select Course --</option>
                  {subjects.map(sub => (<option key={sub._id} value={sub._id}>{sub.courseCode}</option>))}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={styles.inputLabel}>Assessment Type</label>
                <select value={assessmentType} onChange={(e) => setAssessmentType(e.target.value)} disabled={isEditing} style={{ ...styles.inputField, backgroundColor: isEditing ? '#e2e8f0' : '#f1f5f9' }}>
                  <option value="File">📄 Document Upload (AI Context Graded)</option>
                  <option value="Quiz">⏱️ Multiple Choice Quiz (Auto Graded)</option>
                  <option value="Manual">✍️ Physical / Manual Marks (e.g. Midterm, Final Exam)</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: '15px' }}><label style={styles.inputLabel}>Assessment Title</label><input type="text" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required style={styles.inputField} /></div>
            <div style={{ marginBottom: '15px' }}><label style={styles.inputLabel}>Instructions</label><textarea value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} rows="3" style={styles.inputField} /></div>
            
            {/* 🔥 UPDATED: Due Date and Weightage side-by-side */}
            <div style={{ display: 'flex', gap: '20px' }}>
              <div style={{ flex: 1 }}>
                <label style={styles.inputLabel}>Due Date & Time</label>
                <input type="datetime-local" value={taskDueDate} onChange={(e) => setTaskDueDate(e.target.value)} min={isEditing ? undefined : currentDateTime} required style={styles.inputField} />
              </div>
              <div style={{ flex: 1 }}>
                <label style={styles.inputLabel}>Weightage (% of Final Grade)</label>
                <input type="number" min="1" max="100" value={taskWeightage} onChange={(e) => setTaskWeightage(e.target.value)} required placeholder="e.g., 20" style={styles.inputField} />
              </div>
            </div>
          </div>

          {/* FILE UPLOAD CONFIG */}
          {assessmentType === 'File' && (
            <div style={{ ...styles.panel, borderLeft: '4px solid #001f3f' }}>
              <h4 style={styles.subTitle}>2. AI Context & Grading Files</h4>
              {isEditing && <p style={{ color: '#0284c7', fontSize: '13px', marginBottom: '15px', fontWeight: 'bold' }}>ℹ️ You are editing. Leave file uploads blank to keep your originally uploaded files.</p>}
              
              <div style={{ marginBottom: '20px' }}>
                <label style={styles.inputLabel}>Allowed Submission File Types</label>
                <input type="text" value={allowedFileTypes} onChange={(e) => setAllowedFileTypes(e.target.value)} placeholder="e.g., .pdf, .docx, .zip, .java" required style={{ ...styles.inputField, marginBottom: '5px' }} />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={styles.inputLabel}>Upload Assessment Questions (PDF/Word)</label>
                <input type="file" id="questionInput" onChange={(e) => setQuestionFile(e.target.files[0])} required={!isEditing} style={{ ...styles.inputField, marginBottom: '5px' }} />
              </div>

              <div>
                <label style={styles.inputLabel}>Upload Grading Rubric (PDF/Word)</label>
                <input type="file" id="rubricInput" onChange={(e) => setRubricFile(e.target.files[0])} required={!isEditing} style={{ ...styles.inputField, marginBottom: '5px' }} />
              </div>
            </div>
          )}

          {/* QUIZ BUILDER CONFIG */}
          {assessmentType === 'Quiz' && (
            <div style={{ ...styles.panel, borderLeft: '4px solid #0284c7', backgroundColor: '#f0f9ff' }}>
              <h4 style={{ ...styles.subTitle, color: '#0369a1', borderColor: '#bae6fd' }}>2. Quiz Configuration</h4>
              <div style={{ marginBottom: '25px', display: 'flex', alignItems: 'center', gap: '15px' }}>
                <label style={{ ...styles.inputLabel, margin: 0 }}>Time Limit (Minutes):</label>
                <input type="number" value={quizTimeLimit} onChange={(e) => setQuizTimeLimit(e.target.value)} required min="1" style={{ ...styles.inputField, width: '100px' }} />
              </div>

              {quizQuestions.map((q, qIndex) => (
                <div key={qIndex} style={{ backgroundColor: '#ffffff', padding: '20px', borderRadius: '8px', border: '1px solid #bae6fd', marginBottom: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h5 style={{ margin: 0, color: '#0369a1', fontSize: '15px' }}>Question {qIndex + 1}</h5>
                    {quizQuestions.length > 1 && <button type="button" onClick={() => removeQuestion(qIndex)} style={{ padding: '4px 10px', backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #f87171', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>Remove</button>}
                  </div>
                  <input type="text" placeholder="Enter the question text..." value={q.questionText} onChange={(e) => handleQuestionChange(qIndex, 'questionText', e.target.value)} required style={{ ...styles.inputField, marginBottom: '15px', border: '1px solid #7dd3fc' }} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} style={{ display: 'flex', alignItems: 'center', backgroundColor: q.correctAnswerIndex === optIndex ? '#f0fdf4' : '#f8fafc', padding: '10px', border: q.correctAnswerIndex === optIndex ? '2px solid #22c55e' : '1px solid #cbd5e1', borderRadius: '6px' }}>
                        <input type="radio" name={`correct-${qIndex}`} checked={q.correctAnswerIndex === optIndex} onChange={() => handleQuestionChange(qIndex, 'correctAnswerIndex', optIndex)} style={{ marginRight: '10px', cursor: 'pointer', transform: 'scale(1.2)' }} title="Mark as correct answer" />
                        <input type="text" placeholder={`Option ${['A', 'B', 'C', 'D'][optIndex]}`} value={opt} onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)} required style={{ width: '100%', padding: '4px', border: 'none', backgroundColor: 'transparent', outline: 'none', fontSize: '14px' }} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" onClick={addQuestion} style={styles.secondaryBtn}>+ Add Another Question</button>
            </div>
          )}

          {/* MANUAL / PHYSICAL MARKS CONFIG */}
          {assessmentType === 'Manual' && (
            <div style={{ ...styles.panel, borderLeft: '4px solid #16a34a', backgroundColor: '#f0fdf4' }}>
              <h4 style={{ ...styles.subTitle, color: '#15803d' }}>2. Physical Marks Configuration</h4>
              <p style={{ color: '#166534', fontSize: '13px', marginBottom: '15px' }}>
                ℹ️ This assessment is marked physically (offline). No file upload or questions are needed here.
                After publishing, go to the <strong>"Enter Physical Marks"</strong> tab to key in each student's score.
              </p>
              <div style={{ width: '220px' }}>
                <label style={styles.inputLabel}>Full Marks (Total Score)</label>
                <input
                  type="number"
                  min="1"
                  value={taskMaxMarks}
                  onChange={(e) => setTaskMaxMarks(e.target.value)}
                  required
                  placeholder="e.g., 40 or 100"
                  style={styles.inputField}
                />
                <small style={{ color: '#64748b' }}>The total marks this exam is out of.</small>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '15px' }}>
            <button type="submit" style={{ ...styles.primaryBtn, flex: 2 }}>
              {isEditing ? '💾 Save Changes' : `Publish ${assessmentType === 'File' ? 'Assignment' : assessmentType === 'Quiz' ? 'Quiz' : 'Exam'}`}
            </button>
            {isEditing && (
              <button type="button" onClick={cancelEdit} style={{ ...styles.secondaryBtn, flex: 1, backgroundColor: '#f1f5f9', color: '#334155' }}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default CreateAssessment;