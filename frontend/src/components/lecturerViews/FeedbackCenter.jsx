import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const FeedbackCenter = ({ subjects, user, styles }) => {
  const [mode, setMode] = useState('generate'); // 'generate' | 'validate'
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // --- Generate state ---
  const [subjectId, setSubjectId] = useState('');
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [draft, setDraft] = useState(null);

  // --- Validate state ---
  const [pending, setPending] = useState([]);
  const [loadingPending, setLoadingPending] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');

  const config = { headers: { Authorization: `Bearer ${user.token}` } };

  // Load enrolled students when a subject is picked
  useEffect(() => {
    setStudentId('');
    setStudents([]);
    if (!subjectId) return;
    const fetchStudents = async () => {
      try {
        const { data } = await axios.get(`${API_BASE}/api/subjects/${subjectId}/students`, config);
        setStudents(data);
      } catch (err) {
        setError('Failed to load students for this course.');
      }
    };
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  // Load pending feedback when switching to the validate tab
  useEffect(() => {
    if (mode === 'validate') fetchPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const fetchPending = async () => {
    setLoadingPending(true);
    setError('');
    try {
      const { data } = await axios.get(`${API_BASE}/api/feedback/lecturer?status=Pending Validation`, config);
      setPending(data);
    } catch (err) {
      setError('Failed to load pending feedback.');
    } finally {
      setLoadingPending(false);
    }
  };

  const handleGenerate = async () => {
    setMessage(''); setError(''); setDraft(null);
    if (!subjectId || !studentId) return setError('Please select a course and a student.');

    setGenerating(true);
    try {
      const { data } = await axios.post(`${API_BASE}/api/feedback/generate`, { subjectId, studentId }, config);
      setDraft(data);
      setMessage('Draft feedback generated and saved for validation.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate feedback.');
    } finally {
      setGenerating(false);
    }
  };

  const handleValidate = async (id, action, content) => {
    setMessage(''); setError('');
    try {
      await axios.put(`${API_BASE}/api/feedback/${id}/validate`, { action, content }, config);
      setEditingId(null);
      setEditContent('');
      setMessage(
        action === 'reject' ? 'Feedback rejected.' :
        action === 'edit' ? 'Feedback edited and approved.' : 'Feedback approved and released to the student.'
      );
      fetchPending();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update feedback.');
    }
  };

  return (
    <div>
      <h3 style={styles.sectionTitle}>💬 Automated Feedback</h3>

      {/* Sub-tab switch */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button onClick={() => { setMode('generate'); setMessage(''); setError(''); }}
          style={subTab(mode === 'generate')}>✍️ Generate Feedback</button>
        <button onClick={() => { setMode('validate'); setMessage(''); setError(''); }}
          style={subTab(mode === 'validate')}>✅ Validate Feedback</button>
      </div>

      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}
      {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}

      {/* ===================== GENERATE ===================== */}
      {mode === 'generate' && (
        <div>
          <div style={{ ...styles.panel, display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={styles.inputLabel}>1. Select Course</label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} style={styles.inputField}>
                <option value="">-- Choose Course --</option>
                {subjects.map(sub => <option key={sub._id} value={sub._id}>{sub.courseCode} - {sub.name}</option>)}
              </select>
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={styles.inputLabel}>2. Select Student</label>
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={!subjectId} style={styles.inputField}>
                <option value="">-- Choose Student --</option>
                {students.map(s => <option key={s._id} value={s._id}>{s.name} ({s.username})</option>)}
              </select>
              {subjectId && students.length === 0 && (
                <small style={{ color: '#ef4444' }}>No students enrolled in this course.</small>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button onClick={handleGenerate} disabled={generating || !studentId}
                style={{ ...styles.aiBtn, opacity: (generating || !studentId) ? 0.6 : 1 }}>
                {generating ? 'Analyzing...' : '✨ Generate Feedback'}
              </button>
            </div>
          </div>

          {/* Generated draft preview */}
          {draft && (
            <div style={{ ...styles.card, borderLeft: '4px solid #6b21a8' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <strong style={{ color: '#001f3f', fontSize: '16px' }}>
                  Draft for {draft.student?.name} <span style={{ color: '#64748b', fontWeight: 'normal' }}>({draft.subject?.courseCode})</span>
                </strong>
                <span style={{ ...styles.badgeQuiz, backgroundColor: '#fef9c3', color: '#854d0e', border: '1px solid #fde68a' }}>{draft.status}</span>
              </div>
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6', color: '#334155', margin: 0 }}>{draft.content}</p>
              <p style={{ marginTop: '15px', marginBottom: 0, fontSize: '13px', color: '#64748b' }}>
                This draft is saved under <strong>Validate Feedback</strong>. Review and approve it there to release it to the student.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ===================== VALIDATE ===================== */}
      {mode === 'validate' && (
        <div>
          {loadingPending ? (
            <p style={{ color: '#0284c7', fontWeight: 'bold' }}>Loading pending feedback...</p>
          ) : pending.length === 0 ? (
            <p style={{ color: '#64748b', fontStyle: 'italic', padding: '20px', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
              No feedback pending validation. Generate one from the "Generate Feedback" tab.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '20px' }}>
              {pending.map(fb => (
                <div key={fb._id} style={{ ...styles.card, padding: 0, overflow: 'hidden' }}>
                  <div style={{ padding: '15px 20px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ color: '#001f3f', fontSize: '16px' }}>{fb.student?.name}</strong>
                      <span style={{ color: '#64748b', marginLeft: '8px', fontSize: '14px' }}>{fb.subject?.courseCode} - {fb.subject?.name}</span>
                    </div>
                    <span style={{ ...styles.badgeQuiz, backgroundColor: '#fef9c3', color: '#854d0e', border: '1px solid #fde68a' }}>{fb.status}</span>
                  </div>

                  <div style={{ padding: '20px' }}>
                    {editingId === fb._id ? (
                      <>
                        <label style={styles.inputLabel}>Edit feedback</label>
                        <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows="8"
                          style={{ ...styles.inputField, fontFamily: 'inherit', lineHeight: '1.6' }} />
                        <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                          <button onClick={() => handleValidate(fb._id, 'edit', editContent)}
                            style={{ ...styles.primaryBtn, backgroundColor: '#16a34a', padding: '8px 16px', fontSize: '14px' }}>💾 Save & Approve</button>
                          <button onClick={() => { setEditingId(null); setEditContent(''); }} style={styles.secondaryBtn}>Cancel</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6', color: '#334155', margin: '0 0 18px 0' }}>{fb.content}</p>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                          <button onClick={() => { setEditingId(fb._id); setEditContent(fb.content); }} style={styles.secondaryBtn}>✏️ Edit</button>
                          <button onClick={() => handleValidate(fb._id, 'reject')}
                            style={{ ...styles.secondaryBtn, backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>✖ Reject</button>
                          <button onClick={() => handleValidate(fb._id, 'approve')}
                            style={{ ...styles.primaryBtn, backgroundColor: '#16a34a', padding: '8px 16px', fontSize: '14px' }}>✓ Approve</button>
                        </div>
                      </>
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

const subTab = (active) => ({
  padding: '8px 18px',
  backgroundColor: active ? '#6b21a8' : '#f1f5f9',
  color: active ? '#ffffff' : '#475569',
  border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px'
});

export default FeedbackCenter;
