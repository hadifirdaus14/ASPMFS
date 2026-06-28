import React, { useState, useEffect } from 'react';
import axios from 'axios';

const StudentAnalytics = ({ user, styles }) => {
  const [performanceData, setPerformanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const { data } = await axios.get('http://localhost:5000/api/performance/student/me', config);
        
        setPerformanceData(data.performanceData || []);
        setLoading(false);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load analytics.');
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [user.token]);

  // Helper function to color-code grades
  const getGradeColor = (grade) => {
    if (grade.startsWith('A')) return '#16a34a'; // Green
    if (grade.startsWith('B')) return '#0284c7'; // Blue
    if (grade.startsWith('C')) return '#ca8a04'; // Yellow
    if (grade.startsWith('D')) return '#ea580c'; // Orange
    return '#dc2626'; // Red for E/Fail
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Calculating your performance metrics...</div>;
  if (error) return <div style={{ color: '#ef4444', padding: '20px', backgroundColor: '#fef2f2', borderRadius: '8px' }}>{error}</div>;

  return (
    <div>
      <h3 style={styles.sectionTitle}>📊 My Academic Analytics</h3>
      <p style={{ color: '#64748b', marginBottom: '25px', fontSize: '14px' }}>
        Track your current standing, GPA, and assessment progress across all enrolled subjects.
      </p>

      {performanceData.length === 0 ? (
        <div style={{ padding: '30px', backgroundColor: '#f8fafc', borderRadius: '12px', textAlign: 'center', color: '#64748b', border: '1px solid #e2e8f0' }}>
          <p>You are not enrolled in any active subjects yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {performanceData.map((subject) => (
            <div key={subject.subjectId} style={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' }}>
              
              {/* Card Header */}
              <div style={{ backgroundColor: '#f8fafc', padding: '20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px' }}>{subject.courseCode}</span>
                  <h4 style={{ margin: '5px 0 0 0', color: '#0f172a', fontSize: '18px' }}>{subject.subjectName}</h4>
                </div>
                
                {/* Massive Grade Badge */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 'bold' }}>CURRENT GPA</div>
                    <div style={{ fontSize: '24px', fontWeight: '900', color: getGradeColor(subject.stats.letterGrade) }}>
                      {subject.stats.gpa.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ backgroundColor: getGradeColor(subject.stats.letterGrade), color: '#fff', padding: '10px 15px', borderRadius: '8px', fontSize: '28px', fontWeight: '900', lineHeight: '1' }}>
                    {subject.stats.letterGrade}
                  </div>
                </div>
              </div>

              {/* Card Body (Progress Bar & Stats) */}
              <div style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px', fontWeight: 'bold' }}>
                  <span style={{ color: '#334155' }}>Current Grade Percentage</span>
                  <span style={{ color: getGradeColor(subject.stats.letterGrade) }}>{subject.stats.currentPercentage}%</span>
                </div>
                
                {/* Progress Bar Container */}
                <div style={{ height: '12px', width: '100%', backgroundColor: '#e2e8f0', borderRadius: '6px', overflow: 'hidden', marginBottom: '20px' }}>
                  {/* Actual Progress Fill */}
                  <div style={{ height: '100%', width: `${subject.stats.currentPercentage}%`, backgroundColor: getGradeColor(subject.stats.letterGrade), transition: 'width 1s ease-in-out' }}></div>
                </div>

                <div style={{ display: 'flex', gap: '20px', borderTop: '1px solid #f1f5f9', paddingTop: '15px' }}>
                  <div style={{ flex: 1, textAlign: 'center', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Graded Tasks</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a' }}>{subject.gradedTasksCount} <span style={{ color: '#94a3b8', fontSize: '14px' }}>/ {subject.totalTasksCount}</span></div>
                  </div>
                  <div style={{ flex: 1, textAlign: 'center', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Course Evaluated So Far</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f172a' }}>{subject.stats.totalAttemptedWeight}%</div>
                  </div>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentAnalytics;