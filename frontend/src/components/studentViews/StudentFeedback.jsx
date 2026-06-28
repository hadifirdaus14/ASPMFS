import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const StudentFeedback = ({ user, styles }) => {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const config = { headers: { Authorization: `Bearer ${user.token}` } };

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        const { data } = await axios.get(`${API_BASE}/api/feedback/me`, config);
        setFeedback(data);
      } catch (err) {
        // EF1: Failure to retrieve feedback
        setError(err.response?.data?.message || 'Error to retrieve feedback');
      } finally {
        setLoading(false);
      }
    };
    fetchFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.token]);

  const handleOpen = async (fb) => {
    // Toggle: collapse if already open
    if (expandedId === fb._id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(fb._id);

    // Mark as read upon viewing (only the first time)
    if (!fb.isRead) {
      try {
        await axios.put(`${API_BASE}/api/feedback/${fb._id}/read`, {}, config);
        setFeedback(prev => prev.map(f => f._id === fb._id ? { ...f, isRead: true } : f));
      } catch (err) {
        // Non-blocking: viewing still works even if the read flag fails to save
      }
    }
  };

  const unreadCount = feedback.filter(f => !f.isRead).length;

  if (loading) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading your feedback...</div>;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <h3 style={{ ...styles.sectionTitle, marginBottom: 0 }}>📨 My Feedback</h3>
        {unreadCount > 0 && (
          <span style={{ backgroundColor: '#dc2626', color: '#fff', fontSize: '12px', fontWeight: 'bold', padding: '3px 10px', borderRadius: '20px' }}>
            {unreadCount} new
          </span>
        )}
      </div>
      <p style={{ color: '#64748b', margin: '8px 0 25px 0', fontSize: '14px' }}>
        Personalized feedback from your lecturers. Click a card to read it.
      </p>

      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}

      {!error && feedback.length === 0 ? (
        <div style={{ padding: '30px', backgroundColor: '#f8fafc', borderRadius: '12px', textAlign: 'center', color: '#64748b', border: '1px solid #e2e8f0' }}>
          <p style={{ margin: 0 }}>You have no feedback yet. It will appear here once your lecturer releases it.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {feedback.map(fb => {
            const isOpen = expandedId === fb._id;
            return (
              <div key={fb._id} style={{ ...styles.card, padding: 0, overflow: 'hidden', cursor: 'pointer', borderLeft: fb.isRead ? '6px solid #cbd5e1' : '6px solid #0284c7' }} onClick={() => handleOpen(fb)}>
                {/* Header row */}
                <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: isOpen ? '#f8fafc' : '#ffffff' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {!fb.isRead && <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#0284c7', display: 'inline-block' }} title="Unread"></span>}
                      <strong style={{ color: '#001f3f', fontSize: '16px' }}>{fb.subject?.courseCode}</strong>
                      <span style={{ color: '#64748b', fontSize: '14px' }}>{fb.subject?.name}</span>
                    </div>
                    <small style={{ color: '#94a3b8' }}>
                      From {fb.lecturer?.name || 'Lecturer'} · {new Date(fb.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {!fb.isRead && <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#0369a1', backgroundColor: '#e0f2fe', padding: '3px 10px', borderRadius: '20px', border: '1px solid #bae6fd' }}>NEW</span>}
                    <span style={{ color: '#64748b', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>▶</span>
                  </div>
                </div>

                {/* Body */}
                {isOpen && (
                  <div style={{ padding: '20px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
                    <p style={{ whiteSpace: 'pre-wrap', lineHeight: '1.7', color: '#334155', margin: 0 }}>{fb.content}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentFeedback;
