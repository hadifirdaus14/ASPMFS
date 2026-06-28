import React, { useState } from 'react';
import axios from 'axios';

const LecturerAnalytics = ({ subjects, user, styles }) => {
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAnalytics = async (subjectId) => {
    setSelectedSubjectId(subjectId);
    if (!subjectId) return setAnalyticsData(null);
    
    setLoading(true); setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const { data } = await axios.get(`http://localhost:5000/api/performance/subject/${subjectId}`, config);
      setAnalyticsData(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch analytics.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h3 style={styles.sectionTitle}>📈 Class Performance Analytics</h3>
      <p style={{ color: '#64748b', marginBottom: '25px', fontSize: '14px' }}>
        Select a subject to view assessment breakdowns, top performers, and at-risk students.
      </p>

      {/* Subject Selector */}
      <div style={{ marginBottom: '30px' }}>
        <select value={selectedSubjectId} onChange={(e) => fetchAnalytics(e.target.value)} style={{ ...styles.inputField, maxWidth: '400px', border: '2px solid #001f3f' }}>
          <option value="">-- Select a Course to Analyze --</option>
          {subjects.map(sub => (
            <option key={sub._id} value={sub._id}>{sub.courseCode} - {sub.name}</option>
          ))}
        </select>
      </div>

      {loading && <div style={{ color: '#0284c7', fontWeight: 'bold' }}>Crunching the numbers...</div>}
      {error && <div style={{ color: '#ef4444', backgroundColor: '#fef2f2', padding: '15px', borderRadius: '8px' }}>{error}</div>}

      {/* Analytics Dashboard */}
      {analyticsData && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Header Card */}
          <div style={{ backgroundColor: '#001f3f', color: '#fff', padding: '25px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
            <div>
              <h2 style={{ margin: '0 0 5px 0', fontSize: '24px' }}>{analyticsData.courseCode}</h2>
              <p style={{ margin: 0, color: '#94a3b8' }}>Overall Class Average</p>
            </div>
            <div style={{ fontSize: '36px', fontWeight: '900', color: analyticsData.classAverage >= 50 ? '#4ade80' : '#f87171' }}>
              {analyticsData.classAverage}%
            </div>
          </div>

          {/* THE GRAPH: Assessment Breakdown */}
          <div style={styles.panel}>
            <h4 style={{ margin: '0 0 20px 0', color: '#0f172a', fontSize: '18px' }}>Assessment Spread (High / Avg / Low)</h4>
            
            {analyticsData.assessmentGraphData.length === 0 ? <p style={{ color: '#64748b' }}>No graded assessments yet.</p> : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '30px', overflowX: 'auto', paddingBottom: '10px' }}>
                {analyticsData.assessmentGraphData.map((task, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '120px' }}>
                    {/* The Visual Bars Container */}
                    <div style={{ display: 'flex', alignItems: 'flex-end', height: '200px', gap: '4px', backgroundColor: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', width: '100%' }}>
                      {/* High Bar */}
                      <div title={`Highest: ${task.high}%`} style={{ flex: 1, backgroundColor: '#22c55e', height: `${task.high}%`, borderRadius: '4px 4px 0 0', position: 'relative' }}>
                        <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '11px', fontWeight: 'bold', color: '#166534' }}>{task.high}</span>
                      </div>
                      {/* Avg Bar */}
                      <div title={`Average: ${task.avg}%`} style={{ flex: 1, backgroundColor: '#0284c7', height: `${task.avg}%`, borderRadius: '4px 4px 0 0', position: 'relative' }}>
                        <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '11px', fontWeight: 'bold', color: '#0369a1' }}>{task.avg}</span>
                      </div>
                      {/* Low Bar */}
                      <div title={`Lowest: ${task.low}%`} style={{ flex: 1, backgroundColor: '#ef4444', height: `${task.low}%`, borderRadius: '4px 4px 0 0', position: 'relative' }}>
                        <span style={{ position: 'absolute', top: '-20px', left: '50%', transform: 'translateX(-50%)', fontSize: '11px', fontWeight: 'bold', color: '#991b1b' }}>{task.low}</span>
                      </div>
                    </div>
                    {/* Labels */}
                    <span style={{ marginTop: '10px', fontSize: '12px', fontWeight: 'bold', color: '#334155', textAlign: 'center' }}>{task.title}</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>{task.submissionsCount} subs</span>
                  </div>
                ))}
              </div>
            )}
            
            <div style={{ display: 'flex', gap: '15px', marginTop: '15px', fontSize: '12px', color: '#64748b', justifyContent: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '12px', height: '12px', backgroundColor: '#22c55e', borderRadius: '2px' }}></div> Highest Score</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '12px', height: '12px', backgroundColor: '#0284c7', borderRadius: '2px' }}></div> Class Average</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '12px', height: '12px', backgroundColor: '#ef4444', borderRadius: '2px' }}></div> Lowest Score</span>
            </div>
          </div>

          {/* Top Performers */}
          <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '20px' }}>
            <h4 style={{ margin: '0 0 15px 0', color: '#166534', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>🏆 Top Performers (80%+)</h4>
            {analyticsData.topPerformers.length === 0 ? <p style={{ fontSize: '13px', color: '#15803d' }}>No top performers yet.</p> : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {analyticsData.topPerformers.map(student => (
                  <li key={student.studentId} style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#ffffff', padding: '10px 15px', borderRadius: '6px', border: '1px solid #bbf7d0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                    <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#166534' }}>{student.name}</span>
                    <span style={{ fontSize: '14px', fontWeight: '900', color: '#22c55e' }}>{student.stats.currentPercentage}% ({student.stats.letterGrade})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* ML PREDICTION: Predicted At-Risk Students */}
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '5px' }}>
              <h4 style={{ margin: 0, color: '#7c2d12', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>🔮 Predicted At-Risk Students</h4>
              <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#6b21a8', backgroundColor: '#f3e8ff', padding: '4px 10px', borderRadius: '20px', border: '1px solid #e9d5ff' }}>
                ML · Logistic Regression
              </span>
            </div>
            <p style={{ margin: '0 0 18px 0', fontSize: '13px', color: '#64748b' }}>
              Predictive model forecasting each student's probability of failing, based on score average,
              submission completion, performance trend and failing-assessment count.
            </p>

            {(!analyticsData.predictedAtRisk || analyticsData.predictedAtRisk.length === 0) ? (
              <p style={{ fontSize: '13px', color: '#16a34a', backgroundColor: '#f0fdf4', padding: '12px 15px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                ✅ No students are currently predicted to be at risk.
              </p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {analyticsData.predictedAtRisk.map(student => {
                  const risk = student.prediction;
                  const palette = risk.riskLevel === 'High'
                    ? { color: '#991b1b', bg: '#fef2f2', border: '#fecaca', bar: '#ef4444' }
                    : { color: '#92400e', bg: '#fffbeb', border: '#fde68a', bar: '#f59e0b' };

                  return (
                    <li key={student.studentId} style={{ backgroundColor: palette.bg, padding: '15px', borderRadius: '8px', border: `1px solid ${palette.border}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                        <div>
                          <span style={{ fontSize: '15px', fontWeight: 'bold', color: palette.color }}>{student.name}</span>
                          <span style={{ fontSize: '13px', color: '#64748b', marginLeft: '10px' }}>
                            Current: {student.stats.currentPercentage}% ({student.stats.letterGrade})
                          </span>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#fff', backgroundColor: palette.bar, padding: '4px 12px', borderRadius: '20px' }}>
                          {risk.riskLevel} Risk
                        </span>
                      </div>

                      {/* Probability bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                        <div style={{ flex: 1, height: '10px', backgroundColor: '#e2e8f0', borderRadius: '5px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${risk.probability}%`, backgroundColor: palette.bar, transition: 'width 0.6s ease' }}></div>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: '900', color: palette.color, minWidth: '85px', textAlign: 'right' }}>
                          {risk.probability}% fail risk
                        </span>
                      </div>

                      {/* Contributing factors */}
                      {risk.factors && risk.factors.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {risk.factors.map((factor, i) => (
                            <span key={i} style={{ fontSize: '11px', fontWeight: 'bold', color: palette.color, backgroundColor: '#ffffff', padding: '3px 10px', borderRadius: '20px', border: `1px solid ${palette.border}` }}>
                              {factor}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

export default LecturerAnalytics;