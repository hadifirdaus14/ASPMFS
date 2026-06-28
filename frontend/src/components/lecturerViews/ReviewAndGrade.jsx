import React from 'react';

const ReviewAndGrade = ({
  subjects, reviewSubjectId, setReviewSubjectId, setSelectedReviewTask,
  selectedReviewTask, reviewTasks, studentSubmissions, activeManualGradeId,
  setActiveManualGradeId, manualScore, setManualScore, manualNotes, setManualNotes,
  handleManualGradeSubmit, handleGradeSubmission, isGrading,
  expandedBreakdownId, setExpandedBreakdownId, styles
}) => {
  return (
    <div>
      <h3 style={styles.sectionTitle}>Evaluation & Grading Portal</h3>
      
      {/* Top Filter Panel */}
      <div style={{ ...styles.panel, display: 'flex', gap: '20px' }}>
        <div style={{ flex: 1 }}>
          <label style={styles.inputLabel}>1. Select Course</label>
          <select value={reviewSubjectId} onChange={(e) => {setReviewSubjectId(e.target.value); setSelectedReviewTask('');}} style={styles.inputField}>
            <option value="">-- Choose Course --</option>
            {subjects.map(sub => <option key={sub._id} value={sub._id}>{sub.courseCode} - {sub.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={styles.inputLabel}>2. Select Assessment</label>
          <select value={selectedReviewTask} onChange={(e) => setSelectedReviewTask(e.target.value)} disabled={!reviewSubjectId} style={styles.inputField}>
            <option value="">-- Choose Task --</option>
            {reviewTasks.map(task => <option key={task._id} value={task._id}>{task.title} ({task.assessmentType})</option>)}
          </select>
        </div>
      </div>

      {/* Submissions List */}
      {selectedReviewTask && (
        <div>
          <h4 style={{ ...styles.subTitle, marginBottom: '20px' }}>Student Submissions ({studentSubmissions.length})</h4>
          {studentSubmissions.length === 0 ? (
            <p style={{ color: '#64748b', fontStyle: 'italic', padding: '20px', backgroundColor: '#f8fafc', borderRadius: '8px' }}>No submissions received yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '20px' }}>
              {studentSubmissions.map(sub => (
                <div key={sub._id} style={{ ...styles.card, padding: 0, overflow: 'hidden' }}>
                  
                  {/* Submission Header row */}
                  <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <div>
                      <strong style={{ fontSize: '16px', color: '#001f3f' }}>{sub.student.name}</strong> <span style={{ color: '#64748b' }}>({sub.student.username})</span><br/>
                      <small style={{ color: '#94a3b8' }}>Submitted: {new Date(sub.createdAt).toLocaleString()}</small><br/>
                      
                      <div style={{ marginTop: '8px' }}>
                        {sub.submissionFileUrl === 'Quiz_Submitted_Online' ? (
                          <span style={styles.badgeQuiz}>📝 Auto-Graded Quiz</span>
                        ) : sub.submissionFileUrl === 'Manual_Entry' ? (
                          <span style={styles.badgeFile}>✍️ Physical Mark (entered manually)</span>
                        ) : (
                          <a href={`http://localhost:5000/${sub.submissionFileUrl}`} target="_blank" rel="noreferrer" style={{ color: '#0284c7', fontSize: '14px', fontWeight: '600', textDecoration: 'none' }}>📄 Open Uploaded Document ↗</a>
                        )}
                      </div>
                    </div>
                    
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', backgroundColor: sub.status === 'Submitted' ? '#fef08a' : '#dcfce7', color: sub.status === 'Submitted' ? '#854d0e' : '#166534' }}>
                        {sub.status}
                      </span>
                    </div>
                  </div>

                  {/* Actions / Grading Row */}
                  <div style={{ padding: '20px' }}>
                    {activeManualGradeId === sub._id ? (
                      <div style={{ padding: '20px', backgroundColor: '#f0f9ff', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                        <h5 style={{ margin: '0 0 15px 0', color: '#0369a1', fontSize: '15px' }}>Manual Grading Input</h5>
                        <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
                          <div style={{ width: '100px' }}>
                            <label style={styles.inputLabel}>Score (0-100)</label>
                            <input type="number" value={manualScore} onChange={(e) => setManualScore(e.target.value)} min="0" max="100" style={styles.inputField} />
                          </div>
                          <div style={{ flex: 1 }}>
                            <label style={styles.inputLabel}>Feedback Notes</label>
                            <textarea value={manualNotes} onChange={(e) => setManualNotes(e.target.value)} rows="2" style={styles.inputField}></textarea>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '10px' }}>
                          <button onClick={() => handleManualGradeSubmit(sub._id)} style={{ ...styles.primaryBtn, backgroundColor: '#16a34a', padding: '8px 16px', fontSize: '14px' }}>💾 Save Grade</button>
                          <button onClick={() => {setActiveManualGradeId(null); setManualScore(''); setManualNotes('');}} style={styles.secondaryBtn}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end' }}>
                        {sub.submissionFileUrl !== 'Quiz_Submitted_Online' && sub.submissionFileUrl !== 'Manual_Entry' && (
                          <button onClick={() => handleGradeSubmission(sub._id)} disabled={isGrading} style={{ ...styles.aiBtn, opacity: isGrading ? 0.7 : 1 }}>
                            {isGrading ? 'Processing...' : '✨ Grade with AI Engine'}
                          </button>
                        )}
                        <button onClick={() => { setActiveManualGradeId(sub._id); setManualScore(sub.score || ''); setManualNotes(sub.lecturerNotes || ''); }} disabled={isGrading} style={{ ...styles.primaryBtn, padding: '8px 16px', fontSize: '14px' }}>
                          ✍️ Manual Grade
                        </button>
                      </div>
                    )}

                    {/* Display the Generated Score */}
                    {sub.score !== null && (
                      <div style={{ marginTop: '20px', border: '1px solid #e9d5ff', borderRadius: '8px', overflow: 'hidden' }}>
                        <div style={{ padding: '15px 20px', backgroundColor: '#faf5ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <h4 style={{ margin: '0 0 5px 0', color: '#6b21a8', fontSize: '18px' }}>Final Score: {sub.score} / {sub.maxScore || 100}</h4>
                            <p style={{ margin: 0, fontSize: '14px', color: '#475569' }}><strong>Summary:</strong> {sub.lecturerNotes}</p>
                          </div>
                          {sub.aiBreakdown && (
                            <button onClick={() => setExpandedBreakdownId(expandedBreakdownId === sub._id ? null : sub._id)} style={{ padding: '6px 12px', backgroundColor: '#6b21a8', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
                              {expandedBreakdownId === sub._id ? 'Hide Details ▲' : 'View AI Rubric Details ▼'}
                            </button>
                          )}
                        </div>
                        {expandedBreakdownId === sub._id && sub.aiBreakdown && (
                          <div style={{ padding: '20px', backgroundColor: '#ffffff', borderTop: '1px solid #e9d5ff' }}>
                            <h5 style={{ margin: '0 0 10px 0', color: '#581c87', fontSize: '14px' }}>Automated Rubric Evaluation:</h5>
                            <div style={{ fontSize: '14px', lineHeight: '1.6', color: '#334155', whiteSpace: 'pre-wrap' }}>
                              {sub.aiBreakdown}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReviewAndGrade;