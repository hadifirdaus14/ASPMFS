import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const EnterMarks = ({ subjects, user, styles }) => {
  const [subjectId, setSubjectId] = useState('');
  const [manualAssessments, setManualAssessments] = useState([]);
  const [selectedAssessment, setSelectedAssessment] = useState('');

  const [maxMarks, setMaxMarks] = useState(100);
  const [weightage, setWeightage] = useState(null);
  const [roster, setRoster] = useState([]);

  // Local edit buffers keyed by studentId: { score, lecturerNotes }
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const config = { headers: { Authorization: `Bearer ${user.token}` } };

  // 1. Load Manual assessments whenever a subject is chosen
  useEffect(() => {
    setSelectedAssessment('');
    setRoster([]);
    if (!subjectId) return setManualAssessments([]);

    const fetchAssessments = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/assessments/subject/${subjectId}`, config);
        setManualAssessments(res.data.filter(a => a.assessmentType === 'Manual'));
      } catch (err) {
        setError('Failed to load assessments for this course.');
      }
    };
    fetchAssessments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  // 2. Load the class roster whenever an assessment is chosen
  useEffect(() => {
    if (!selectedAssessment) { setRoster([]); return; }
    fetchRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAssessment]);

  const fetchRoster = async () => {
    setMessage(''); setError('');
    try {
      const res = await axios.get(`${API_BASE}/api/submissions/manual/${selectedAssessment}/roster`, config);
      setMaxMarks(res.data.maxMarks);
      setWeightage(res.data.weightage);
      setRoster(res.data.roster);

      // Seed drafts from existing marks
      const seed = {};
      res.data.roster.forEach(r => {
        seed[r.studentId] = {
          score: r.score === null || r.score === undefined ? '' : r.score,
          lecturerNotes: r.lecturerNotes || ''
        };
      });
      setDrafts(seed);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load class roster.');
    }
  };

  const handleDraftChange = (studentId, field, value) => {
    setDrafts(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: value }
    }));
  };

  const handleSave = async (studentId) => {
    setMessage(''); setError('');
    const draft = drafts[studentId] || {};

    if (draft.score === '' || draft.score === null || draft.score === undefined) {
      return setError('Please enter a score before saving.');
    }
    if (Number(draft.score) < 0 || Number(draft.score) > maxMarks) {
      return setError(`Score must be between 0 and ${maxMarks}.`);
    }

    setSavingId(studentId);
    try {
      await axios.post(
        `${API_BASE}/api/submissions/manual/${selectedAssessment}`,
        { studentId, score: draft.score, lecturerNotes: draft.lecturerNotes },
        config
      );
      setMessage('Mark saved.');
      await fetchRoster(); // refresh statuses
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save mark.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div>
      <h3 style={styles.sectionTitle}>✍️ Enter Physical Marks</h3>
      <p style={{ color: '#64748b', marginTop: '-10px', marginBottom: '20px' }}>
        Key in marks for assessments graded offline (Midterm Test, Final Exam, etc.).
        Saved marks feed directly into Performance Analytics and student grades.
      </p>

      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}
      {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}

      {/* Filter Panel */}
      <div style={{ ...styles.panel, display: 'flex', gap: '20px' }}>
        <div style={{ flex: 1 }}>
          <label style={styles.inputLabel}>1. Select Course</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} style={styles.inputField}>
            <option value="">-- Choose Course --</option>
            {subjects.map(sub => <option key={sub._id} value={sub._id}>{sub.courseCode} - {sub.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={styles.inputLabel}>2. Select Physical Assessment</label>
          <select value={selectedAssessment} onChange={(e) => setSelectedAssessment(e.target.value)} disabled={!subjectId} style={styles.inputField}>
            <option value="">-- Choose Assessment --</option>
            {manualAssessments.map(a => <option key={a._id} value={a._id}>{a.title}</option>)}
          </select>
          {subjectId && manualAssessments.length === 0 && (
            <small style={{ color: '#ef4444' }}>No physical assessments yet. Create one in "Create Assessment".</small>
          )}
        </div>
      </div>

      {/* Roster Table */}
      {selectedAssessment && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h4 style={{ ...styles.subTitle, margin: 0 }}>Class Roster ({roster.length})</h4>
            <div style={{ fontSize: '13px', color: '#475569' }}>
              <span style={{ ...styles.badgeFile }}>Out of {maxMarks} marks</span>
              {weightage !== null && <span style={{ ...styles.badgeQuiz }}>Worth {weightage}% of grade</span>}
            </div>
          </div>

          {roster.length === 0 ? (
            <p style={{ color: '#64748b', fontStyle: 'italic', padding: '20px', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
              No students are enrolled in this course yet.
            </p>
          ) : (
            <div style={{ ...styles.card, padding: 0, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8fafc', textAlign: 'left' }}>
                    <th style={thStyle}>Student</th>
                    <th style={{ ...thStyle, width: '120px' }}>Score (/{maxMarks})</th>
                    <th style={thStyle}>Notes (optional)</th>
                    <th style={{ ...thStyle, width: '110px' }}>Status</th>
                    <th style={{ ...thStyle, width: '110px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map(r => {
                    const draft = drafts[r.studentId] || { score: '', lecturerNotes: '' };
                    const isEntered = r.status === 'Validated';
                    return (
                      <tr key={r.studentId} style={{ borderTop: '1px solid #e2e8f0' }}>
                        <td style={tdStyle}>
                          <strong style={{ color: '#001f3f' }}>{r.name}</strong><br />
                          <small style={{ color: '#94a3b8' }}>{r.username}</small>
                        </td>
                        <td style={tdStyle}>
                          <input
                            type="number"
                            min="0"
                            max={maxMarks}
                            value={draft.score}
                            onChange={(e) => handleDraftChange(r.studentId, 'score', e.target.value)}
                            style={{ ...styles.inputField, padding: '8px 10px' }}
                          />
                        </td>
                        <td style={tdStyle}>
                          <input
                            type="text"
                            value={draft.lecturerNotes}
                            placeholder="Feedback..."
                            onChange={(e) => handleDraftChange(r.studentId, 'lecturerNotes', e.target.value)}
                            style={{ ...styles.inputField, padding: '8px 10px' }}
                          />
                        </td>
                        <td style={tdStyle}>
                          <span style={{
                            padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold',
                            backgroundColor: isEntered ? '#dcfce7' : '#fef9c3',
                            color: isEntered ? '#166534' : '#854d0e'
                          }}>
                            {isEntered ? 'Entered' : 'Pending'}
                          </span>
                        </td>
                        <td style={tdStyle}>
                          <button
                            onClick={() => handleSave(r.studentId)}
                            disabled={savingId === r.studentId}
                            style={{ ...styles.primaryBtn, padding: '8px 14px', fontSize: '13px', backgroundColor: '#16a34a', opacity: savingId === r.studentId ? 0.7 : 1 }}
                          >
                            {savingId === r.studentId ? 'Saving...' : '💾 Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const thStyle = { padding: '14px 16px', fontSize: '13px', color: '#475569', fontWeight: 'bold', borderBottom: '1px solid #e2e8f0' };
const tdStyle = { padding: '12px 16px', verticalAlign: 'middle', fontSize: '14px' };

export default EnterMarks;
