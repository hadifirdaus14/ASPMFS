import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const ValidateMarks = ({ user, styles }) => {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editScore, setEditScore] = useState('');

  const config = { headers: { Authorization: `Bearer ${user.token}` } };

  const fetchPending = async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API_BASE}/api/submissions/pending-validation`, config);
      setPending(data);
    } catch (err) {
      setError('Failed to load marks pending validation.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.token]);

  // action: validate (approve as-is) or validate with adjusted score
  const handleValidate = async (id, score) => {
    setMessage(''); setError(''); setSavingId(id);
    try {
      const body = score !== undefined ? { score } : {};
      await axios.put(`${API_BASE}/api/submissions/${id}/validate`, body, config);
      setMessage(score !== undefined ? 'Mark adjusted and validated.' : 'Mark validated.');
      setEditingId(null); setEditScore('');
      // Remove from the pending list (it is now Validated)
      setPending(prev => prev.filter(s => s._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save. Please try again.');
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading pending marks...</div>;

  // Group pending submissions by assessment so the lecturer reviews one at a time
  const groups = Object.values(
    pending.reduce((acc, sub) => {
      const key = sub.assessment?._id || 'unknown';
      if (!acc[key]) acc[key] = { assessment: sub.assessment, items: [] };
      acc[key].items.push(sub);
      return acc;
    }, {})
  );

  return (
    <div>
      <h3 style={styles.sectionTitle}>✅ Validate Marks</h3>
      <p style={{ color: '#64748b', marginTop: '-10px', marginBottom: '20px', fontSize: '14px' }}>
        Review system-generated marks and approve them, or adjust before approving. Validated marks are released for tracking, reporting and analysis.
      </p>

      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}
      {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}

      {pending.length === 0 ? (
        <p style={{ color: '#64748b', fontStyle: 'italic', padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #eef2f7' }}>
          🎉 No marks pending validation. All system-generated marks have been reviewed.
        </p>
      ) : (
        <div style={{ display: 'grid', gap: '28px' }}>
          {groups.map(group => (
            <div key={group.assessment?._id || 'unknown'}>
              {/* Assessment group header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px', paddingBottom: '10px', borderBottom: '2px solid #eef2f7' }}>
                <div>
                  <h4 style={{ margin: 0, color: '#0f172a', fontSize: '17px' }}>
                    {group.assessment?.subject?.name} · {group.assessment?.title}
                    {group.assessment?.subject?.courseCode && (
                      <span style={{ color: '#94a3b8', fontSize: '13px', fontWeight: '500', marginLeft: '8px' }}>{group.assessment.subject.courseCode}</span>
                    )}
                    <span style={{ ...styles.badgeFile, marginLeft: '10px' }}>{group.assessment?.assessmentType}</span>
                  </h4>
                </div>
                <span style={{ fontSize: '12px', fontWeight: '700', backgroundColor: '#fef9c3', color: '#854d0e', padding: '4px 12px', borderRadius: '20px', border: '1px solid #fde68a' }}>
                  {group.items.length} pending
                </span>
              </div>

              {/* Student marks for this assessment */}
              <div style={{ display: 'grid', gap: '14px' }}>
                {group.items.map(sub => {
                  const maxScore = sub.maxScore || 100;
                  const pct = Math.round((sub.score / maxScore) * 100);
                  const isEditing = editingId === sub._id;
                  return (
                    <div key={sub._id} style={{ ...styles.card, padding: '18px 20px', cursor: 'default' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                        <div>
                          <strong style={{ color: '#0f172a', fontSize: '15px' }}>{sub.student?.name}</strong>
                          <span style={{ color: '#64748b', fontSize: '13px', marginLeft: '8px' }}>({sub.student?.username})</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                          <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Mark:</span>
                          <span style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>{sub.score} / {maxScore}</span>
                          <span style={{ fontSize: '13px', color: '#64748b' }}>({pct}%)</span>
                        </div>
                      </div>

                      {sub.lecturerNotes && (
                        <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#475569' }}><strong>Summary:</strong> {sub.lecturerNotes}</p>
                      )}

                      {sub.aiBreakdown && (
                        <div style={{ marginBottom: '14px' }}>
                          <button onClick={() => setExpandedId(expandedId === sub._id ? null : sub._id)} style={{ ...styles.secondaryBtn, fontSize: '13px' }}>
                            {expandedId === sub._id ? 'Hide grading details ▲' : 'View grading details ▼'}
                          </button>
                          {expandedId === sub._id && (
                            <div style={{ marginTop: '10px', padding: '15px', backgroundColor: '#f8fafc', border: '1px solid #eef2f7', borderRadius: '10px', fontSize: '14px', lineHeight: '1.6', color: '#334155', whiteSpace: 'pre-wrap' }}>
                              {sub.aiBreakdown}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      {isEditing ? (
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', backgroundColor: '#f0f9ff', padding: '15px', borderRadius: '10px', border: '1px solid #bae6fd' }}>
                          <div style={{ width: '140px' }}>
                            <label style={styles.inputLabel}>Adjusted Score (0-{maxScore})</label>
                            <input type="number" min="0" max={maxScore} value={editScore} onChange={(e) => setEditScore(e.target.value)} style={styles.inputField} />
                          </div>
                          <button onClick={() => handleValidate(sub._id, editScore)} disabled={savingId === sub._id || editScore === ''}
                            style={{ ...styles.primaryBtn, background: 'linear-gradient(135deg,#16a34a,#22c55e)', padding: '11px 18px', fontSize: '14px', opacity: (savingId === sub._id || editScore === '') ? 0.6 : 1 }}>
                            {savingId === sub._id ? 'Saving...' : '💾 Save & Validate'}
                          </button>
                          <button onClick={() => { setEditingId(null); setEditScore(''); }} style={styles.secondaryBtn}>Cancel</button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                          <button onClick={() => { setEditingId(sub._id); setEditScore(String(sub.score)); }} style={styles.secondaryBtn}>✏️ Adjust Mark</button>
                          <button onClick={() => handleValidate(sub._id)} disabled={savingId === sub._id}
                            style={{ ...styles.primaryBtn, background: 'linear-gradient(135deg,#16a34a,#22c55e)', padding: '10px 18px', fontSize: '14px', opacity: savingId === sub._id ? 0.6 : 1 }}>
                            {savingId === sub._id ? 'Saving...' : '✓ Approve Mark'}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ValidateMarks;
