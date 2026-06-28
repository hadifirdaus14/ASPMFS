import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const ReportCenter = ({ subjects, user, styles }) => {
  const [subjectId, setSubjectId] = useState('');
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  const config = { headers: { Authorization: `Bearer ${user.token}` } };

  // Load students when a course is picked
  useEffect(() => {
    setStudentId('');
    setStudents([]);
    setReport(null);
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

  // Load the report when a student is picked
  useEffect(() => {
    setReport(null);
    if (!subjectId || !studentId) return;
    const fetchReport = async () => {
      setLoading(true); setError('');
      try {
        const { data } = await axios.get(`${API_BASE}/api/reports/student/${subjectId}/${studentId}`, config);
        setReport(data);
      } catch (err) {
        setError(err.response?.data?.message || 'The report cannot be generated');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const handleDownload = async (format) => {
    setError('');
    setDownloading(format);
    try {
      const res = await axios.get(
        `${API_BASE}/api/reports/student/${subjectId}/${studentId}/${format}`,
        { ...config, responseType: 'blob' }
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      a.download = `${report.student.name}-${report.subject.courseCode}-report.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to generate the report file. Please try again.');
    } finally {
      setDownloading('');
    }
  };

  const gradeColor = (grade = '') => {
    if (grade.startsWith('A')) return '#16a34a';
    if (grade.startsWith('B')) return '#0284c7';
    if (grade.startsWith('C')) return '#ca8a04';
    if (grade.startsWith('D')) return '#ea580c';
    return '#dc2626';
  };

  return (
    <div>
      <h3 style={styles.sectionTitle}>📄 Student Reports</h3>
      <p style={{ color: '#64748b', marginTop: '-10px', marginBottom: '20px', fontSize: '14px' }}>
        View a student's detailed performance report and export it as PDF or Excel.
      </p>

      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}

      {/* Selectors */}
      <div style={{ ...styles.panel, display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <label style={styles.inputLabel}>1. Select Course</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} style={styles.inputField}>
            <option value="">-- Choose Course --</option>
            {subjects.map(sub => <option key={sub._id} value={sub._id}>{sub.courseCode} - {sub.name}</option>)}
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <label style={styles.inputLabel}>2. Select Student</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={!subjectId} style={styles.inputField}>
            <option value="">-- Choose Student --</option>
            {students.map(s => <option key={s._id} value={s._id}>{s.name} ({s.username})</option>)}
          </select>
          {subjectId && students.length === 0 && (
            <small style={{ color: '#ef4444' }}>No students enrolled in this course.</small>
          )}
        </div>
      </div>

      {loading && <p style={{ color: '#4f46e5', fontWeight: 'bold' }}>Generating report...</p>}

      {/* Report view */}
      {report && !loading && (
        <div>
          {/* Header + download actions */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <div>
              <h4 style={{ margin: '0 0 2px 0', color: '#0f172a', fontSize: '18px' }}>{report.student.name}</h4>
              <span style={{ color: '#64748b', fontSize: '14px' }}>
                {report.subject.courseCode} - {report.subject.name} · {report.student.username}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => handleDownload('pdf')} disabled={!report.hasData || downloading === 'pdf'}
                style={{ ...styles.primaryBtn, backgroundColor: '#dc2626', background: '#dc2626', padding: '10px 18px', fontSize: '14px', opacity: (!report.hasData || downloading === 'pdf') ? 0.5 : 1 }}>
                {downloading === 'pdf' ? 'Preparing...' : '⬇ PDF'}
              </button>
              <button onClick={() => handleDownload('excel')} disabled={!report.hasData || downloading === 'excel'}
                style={{ ...styles.primaryBtn, backgroundColor: '#16a34a', background: '#16a34a', padding: '10px 18px', fontSize: '14px', opacity: (!report.hasData || downloading === 'excel') ? 0.5 : 1 }}>
                {downloading === 'excel' ? 'Preparing...' : '⬇ Excel'}
              </button>
            </div>
          </div>

          {/* AF2: Missing performance data */}
          {!report.hasData && (
            <div style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '16px 20px', color: '#92400e', marginBottom: '20px' }}>
              ⚠️ This student has no graded work yet, so the report has no performance data. Exporting is disabled until marks exist.
            </div>
          )}

          {/* Summary cards */}
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <SummaryCard label="Current Grade" value={`${report.summary.currentPercentage}%`} color={gradeColor(report.summary.letterGrade)} />
            <SummaryCard label="Letter Grade" value={report.summary.letterGrade} color={gradeColor(report.summary.letterGrade)} />
            <SummaryCard label="GPA" value={report.summary.gpa.toFixed(2)} color="#4f46e5" />
            <SummaryCard label="Class Average" value={`${report.classAverage}%`} color="#0ea5e9" />
            <SummaryCard label="Graded Tasks" value={`${report.summary.gradedCount}/${report.summary.totalAssessments}`} color="#64748b" />
          </div>

          {/* Assessment table */}
          <div style={{ ...styles.card, padding: 0, overflow: 'hidden', cursor: 'default' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#eef2ff', textAlign: 'left' }}>
                  <th style={th}>Assessment</th>
                  <th style={th}>Type</th>
                  <th style={th}>Weight</th>
                  <th style={th}>Score</th>
                  <th style={th}>%</th>
                  <th style={th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {report.assessments.map((a, i) => (
                  <tr key={i} style={{ borderTop: '1px solid #eef2f7' }}>
                    <td style={td}><strong style={{ color: '#0f172a' }}>{a.title}</strong></td>
                    <td style={td}>{a.type}</td>
                    <td style={td}>{a.weightage}%</td>
                    <td style={td}>{a.graded ? `${a.score} / ${a.maxScore}` : '—'}</td>
                    <td style={{ ...td, fontWeight: 'bold', color: a.graded ? gradeColor(report.summary.letterGrade) : '#94a3b8' }}>
                      {a.graded ? `${a.percentage}%` : '—'}
                    </td>
                    <td style={td}>
                      <span style={{
                        fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px',
                        backgroundColor: a.graded ? '#dcfce7' : '#f1f5f9',
                        color: a.graded ? '#166534' : '#64748b'
                      }}>{a.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

const SummaryCard = ({ label, value, color }) => (
  <div style={{ flex: 1, minWidth: '130px', backgroundColor: '#f8fafc', border: '1px solid #eef2f7', borderRadius: '14px', padding: '16px 18px' }}>
    <div style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', marginBottom: '6px' }}>{label}</div>
    <div style={{ fontSize: '24px', fontWeight: '800', color }}>{value}</div>
  </div>
);

const th = { padding: '13px 16px', fontSize: '13px', color: '#4338ca', fontWeight: '700', borderBottom: '1px solid #e2e8f0' };
const td = { padding: '12px 16px', fontSize: '14px', color: '#334155', verticalAlign: 'middle' };

export default ReportCenter;
