import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const StudyRecommendations = ({ user, styles }) => {
  const [recs, setRecs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRecommendations = async () => {
    setLoading(true);
    setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get(`${API_BASE}/api/performance/recommendations/me`, config);
      setRecs(data.recommendations);
    } catch (err) {
      // Surfaces the SRS error messages (EF1 / EF2) returned by the backend
      setError(err.response?.data?.message || 'Unable to load study recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.token]);

  const statusColor = (status) => {
    if (status === 'Strong') return { color: '#166534', bg: '#f0fdf4', border: '#bbf7d0' };
    if (status === 'Needs Improvement') return { color: '#991b1b', bg: '#fef2f2', border: '#fecaca' };
    return { color: '#92400e', bg: '#fffbeb', border: '#fde68a' }; // Average / default
  };

  return (
    <div>
      <div>
        <h3 style={styles.sectionTitle}>💡 Study Recommendations</h3>
        <p style={{ color: '#64748b', marginBottom: '20px', fontSize: '14px' }}>
          A personalized study strategy generated from your performance analytics. It stays the same until your marks change.
        </p>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '50px', color: '#0284c7', fontWeight: 'bold' }}>
          Analyzing your performance and building your study plan...
        </div>
      )}

      {error && !loading && (
        <div style={styles.errorBanner}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {recs && !loading && !error && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Basic-mode notice (AF1: insufficient data) */}
          {recs.mode === 'basic' && (
            <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '15px 20px', color: '#92400e', fontSize: '14px' }}>
              ℹ️ You don't have enough graded work yet for a fully personalized plan, so here are general study tips. Complete more assessments to unlock tailored recommendations.
            </div>
          )}

          {/* Overall Summary */}
          {recs.overallSummary && (
            <div style={{ backgroundColor: '#001f3f', color: '#fff', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
              <h4 style={{ margin: '0 0 10px 0', fontSize: '16px', color: '#93c5fd' }}>Your Academic Snapshot</h4>
              <p style={{ margin: 0, fontSize: '15px', lineHeight: '1.6' }}>{recs.overallSummary}</p>
            </div>
          )}

          {/* Focus Areas */}
          {recs.focusAreas && recs.focusAreas.length > 0 && (
            <div style={styles.panel}>
              <h4 style={{ ...styles.subTitle, marginTop: 0 }}>🎯 Focus Areas</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {recs.focusAreas.map((area, i) => (
                  <span key={i} style={{ backgroundColor: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '8px 14px', borderRadius: '20px', fontSize: '14px', fontWeight: '600' }}>
                    {area}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Study Strategies */}
          {recs.studyStrategies && recs.studyStrategies.length > 0 && (
            <div style={styles.panel}>
              <h4 style={{ ...styles.subTitle, marginTop: 0 }}>📚 Recommended Study Strategies</h4>
              <div style={{ display: 'grid', gap: '12px' }}>
                {recs.studyStrategies.map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', backgroundColor: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ minWidth: '28px', height: '28px', borderRadius: '50%', backgroundColor: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px' }}>{i + 1}</div>
                    <div>
                      <div style={{ fontWeight: 'bold', color: '#0f172a', fontSize: '15px', marginBottom: '3px' }}>{s.title}</div>
                      <div style={{ color: '#475569', fontSize: '14px', lineHeight: '1.5' }}>{s.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Per-Subject Advice */}
          {recs.subjectAdvice && recs.subjectAdvice.length > 0 && (
            <div style={styles.panel}>
              <h4 style={{ ...styles.subTitle, marginTop: 0 }}>📋 Subject-by-Subject Advice</h4>
              <div style={{ display: 'grid', gap: '12px' }}>
                {recs.subjectAdvice.map((sa, i) => {
                  const c = statusColor(sa.status);
                  return (
                    <div key={i} style={{ backgroundColor: c.bg, border: `1px solid ${c.border}`, borderRadius: '8px', padding: '15px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '10px' }}>
                        <div>
                          <strong style={{ color: '#0f172a', fontSize: '15px' }}>{sa.subjectName || sa.courseCode}</strong>
                          {sa.subjectName && <span style={{ color: '#94a3b8', fontSize: '12px', marginLeft: '8px' }}>{sa.courseCode}</span>}
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#fff', backgroundColor: c.color, padding: '3px 10px', borderRadius: '20px', whiteSpace: 'nowrap' }}>{sa.status}</span>
                      </div>
                      <p style={{ margin: 0, color: '#334155', fontSize: '14px', lineHeight: '1.5' }}>{sa.advice}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default StudyRecommendations;
