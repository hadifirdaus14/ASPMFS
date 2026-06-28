import React from 'react';

const AssessmentDetail = ({ selectedTask, existingSubmission, handleFileSubmit, setFile, startQuizEngine, expandedFeedbackId, setExpandedFeedbackId, styles }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Top Panel: Instructions & Files */}
      <div style={styles.panel}>
        <h4 style={{ marginTop: 0, color: '#001f3f', fontSize: '18px', borderBottom: '2px solid #f1f5f9', paddingBottom: '10px' }}>Assessment Instructions</h4>
        
        <p style={{ color: '#475569', whiteSpace: 'pre-wrap', marginBottom: '20px', lineHeight: '1.6' }}>
          {selectedTask.description || 'No instructions provided by the instructor.'}
        </p>

        {/* DOWNLOAD QUESTION FILE BUTTON */}
        {selectedTask.assessmentType === 'File' && selectedTask.questionFileUrl && (
          <div style={{ marginBottom: '25px', padding: '15px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '8px' }}>
            <h5 style={{ margin: '0 0 10px 0', color: '#0369a1', fontSize: '14px' }}>Attached Files:</h5>
            <a 
              href={`http://localhost:5000/${selectedTask.questionFileUrl}`} 
              target="_blank" 
              rel="noreferrer" 
              style={{ display: 'inline-block', padding: '10px 16px', backgroundColor: '#ffffff', color: '#0284c7', textDecoration: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', border: '1px solid #7dd3fc', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', transition: 'all 0.2s ease' }}
            >
              📄 Download Question File
            </a>
          </div>
        )}

        <div style={{ display: 'flex', gap: '20px', fontSize: '14px', color: '#64748b', backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px' }}>
          <span><strong>🗓️ Due Date:</strong> {new Date(selectedTask.dueDate).toLocaleString()}</span>
          {selectedTask.assessmentType === 'Quiz' && <span><strong>⏱️ Time Limit:</strong> {selectedTask.timeLimit} Minutes</span>}
          {selectedTask.assessmentType === 'Manual' && <span><strong>📝 Full Marks:</strong> {selectedTask.maxMarks || 100}</span>}
        </div>
      </div>

      {/* Bottom Panel: Manual (physically-graded) read-only view */}
      {selectedTask.assessmentType === 'Manual' ? (
        existingSubmission && existingSubmission.score !== null && existingSubmission.score !== undefined ? (
          <div style={{ border: '1px solid #bbf7d0', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ padding: '20px 25px', backgroundColor: '#f0fdf4', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #bbf7d0' }}>
              <div>
                <h4 style={{ margin: '0 0 5px 0', color: '#166534', fontSize: '18px' }}>🎯 Mark Recorded by Instructor</h4>
                <p style={{ margin: 0, fontSize: '14px', color: '#15803d' }}>This assessment was graded physically (offline).</p>
              </div>
              <span style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', backgroundColor: '#16a34a', color: 'white' }}>
                Status: {existingSubmission.status}
              </span>
            </div>
            <div style={{ padding: '25px', backgroundColor: '#ffffff' }}>
              <h3 style={{ margin: '0 0 20px 0', color: '#001f3f', fontSize: '24px' }}>
                Your Mark: <span style={{ color: '#0284c7' }}>{existingSubmission.score} / {existingSubmission.maxScore || 100}</span>
              </h3>
              {existingSubmission.lecturerNotes && (
                <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '8px', borderLeft: '4px solid #001f3f' }}>
                  <p style={{ margin: 0, fontSize: '15px', color: '#334155', lineHeight: '1.5' }}><strong>Instructor Feedback:</strong><br/>{existingSubmission.lecturerNotes}</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={{ ...styles.panel, borderTop: '5px solid #d97706', textAlign: 'center', padding: '40px 25px' }}>
            <h4 style={{ marginTop: 0, color: '#b45309', fontSize: '18px' }}>⏳ Awaiting Your Mark</h4>
            <p style={{ color: '#64748b', margin: 0, lineHeight: '1.6' }}>
              This assessment is graded physically (offline) by your instructor.<br/>
              Your mark will appear here once it has been recorded. There is nothing to submit online.
            </p>
          </div>
        )
      ) : existingSubmission ? (
        
        (() => {
          const isValidated = existingSubmission.status === 'Validated';
          // A student only sees the score/feedback once the lecturer has validated it.
          const statusLabel = isValidated
            ? 'Validated'
            : (existingSubmission.status === 'System Graded' ? 'Pending Validation' : 'Awaiting Review');

          return (
            <div style={{ border: `1px solid ${isValidated ? '#bbf7d0' : '#fde68a'}`, borderRadius: '12px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
              <div style={{ padding: '20px 25px', backgroundColor: isValidated ? '#f0fdf4' : '#fffbeb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${isValidated ? '#bbf7d0' : '#fde68a'}` }}>
                <div>
                  <h4 style={{ margin: '0 0 5px 0', color: isValidated ? '#166534' : '#92400e', fontSize: '18px' }}>✅ Assessment Successfully Submitted</h4>
                  <p style={{ margin: 0, fontSize: '14px', color: isValidated ? '#15803d' : '#b45309' }}>Timestamp: {new Date(existingSubmission.createdAt).toLocaleString()}</p>
                </div>
                <span style={{ padding: '6px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: 'bold', backgroundColor: isValidated ? '#16a34a' : '#fef08a', color: isValidated ? 'white' : '#854d0e' }}>
                  Status: {statusLabel}
                </span>
              </div>

              {isValidated ? (
                <div style={{ padding: '25px', backgroundColor: '#ffffff' }}>
                  <h3 style={{ margin: '0 0 20px 0', color: '#001f3f', fontSize: '24px' }}>
                    Score: <span style={{ color: '#0284c7' }}>{existingSubmission.score} / {existingSubmission.maxScore || 100}</span>
                  </h3>

                  <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '8px', borderLeft: '4px solid #001f3f' }}>
                    <p style={{ margin: '0 0 15px 0', fontSize: '15px', color: '#334155', lineHeight: '1.5' }}><strong>Instructor Feedback:</strong><br/>{existingSubmission.lecturerNotes}</p>

                    {existingSubmission.aiBreakdown && (
                      <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #e2e8f0' }}>
                        <button onClick={() => setExpandedFeedbackId(expandedFeedbackId === existingSubmission._id ? null : existingSubmission._id)} style={{ padding: '8px 16px', backgroundColor: '#e2e8f0', color: '#334155', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}>
                          {expandedFeedbackId === existingSubmission._id ? 'Hide Rubric Breakdown ▲' : 'View Detailed Rubric Breakdown ▼'}
                        </button>
                        {expandedFeedbackId === existingSubmission._id && (
                          <div style={{ marginTop: '15px', padding: '20px', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', lineHeight: '1.7', color: '#334155', whiteSpace: 'pre-wrap' }}>
                            {existingSubmission.aiBreakdown}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ padding: '30px', backgroundColor: '#ffffff', textAlign: 'center', color: '#92400e' }}>
                  <p style={{ margin: 0, fontWeight: '600' }}>⏳ Your submission is awaiting validation by your lecturer.</p>
                  <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: '#64748b' }}>Your score and feedback will appear here once it has been validated.</p>
                </div>
              )}
            </div>
          );
        })()

      ) : (
        <div style={{ ...styles.panel, borderTop: '5px solid #001f3f' }}>
          <h4 style={{ marginTop: 0, color: '#001f3f', fontSize: '18px' }}>Submission Portal</h4>
          
          {selectedTask.assessmentType === 'File' ? (
            <form onSubmit={handleFileSubmit} style={{ marginTop: '20px' }}>
              
              {/* --- ENFORCED FILE UPLOAD --- */}
              <label style={styles.inputLabel}>
                Upload Your Answer Document 
                <span style={{ color: '#0284c7', marginLeft: '8px', fontWeight: 'normal' }}>
                  (Allowed: {selectedTask.allowedFileTypes || '.pdf, .docx'})
                </span>
              </label>
              
              <input 
                type="file" 
                id="fileInput" 
                accept={selectedTask.allowedFileTypes || '.pdf,.docx'}
                onChange={(e) => setFile(e.target.files[0])} 
                required 
                style={{ ...styles.inputField, marginBottom: '20px', border: '1px solid #0284c7' }} 
              />
              <button type="submit" style={{ ...styles.primaryBtn, width: '100%' }}>Submit Assessment</button>
            </form>
          ) : (
            <div style={{ textAlign: 'center', padding: '30px 0' }}>
              <div style={{ display: 'inline-block', backgroundColor: '#fef2f2', padding: '15px 25px', borderRadius: '8px', marginBottom: '25px', border: '1px solid #fecaca' }}>
                <p style={{ margin: 0, color: '#991b1b', fontSize: '14px', fontWeight: 'bold' }}>⚠️ Warning: Timed Assessment</p>
                <p style={{ margin: '5px 0 0 0', color: '#7f1d1d', fontSize: '13px' }}>Once started, the timer cannot be paused. Ensure you have a stable connection.</p>
              </div><br/>
              <button onClick={() => startQuizEngine(selectedTask)} style={styles.quizBtn}>⏱️ Start Quiz Now</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AssessmentDetail;