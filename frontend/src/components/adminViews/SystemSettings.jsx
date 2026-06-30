import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000';

const SystemSettings = ({ user, styles }) => {
  const [gradeScale, setGradeScale] = useState([]);
  const [riskThresholds, setRiskThresholds] = useState({ mediumRiskMin: 33, highRiskMin: 66 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const config = { headers: { Authorization: `Bearer ${user.token}` } };

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await axios.get(`${API_BASE}/api/settings`, config);
        setGradeScale(data.gradeScale || []);
        if (data.riskThresholds) setRiskThresholds(data.riskThresholds);
      } catch (err) {
        setError('Failed to load system settings.');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.token]);

  const updateTier = (index, field, value) => {
    setGradeScale(prev => prev.map((t, i) => i === index ? { ...t, [field]: value } : t));
  };

  const handleSave = async () => {
    setMessage(''); setError(''); setSaving(true);
    try {
      const payload = {
        gradeScale: gradeScale.map(t => ({ grade: t.grade, min: Number(t.min), gpa: Number(t.gpa) })),
        riskThresholds: { mediumRiskMin: Number(riskThresholds.mediumRiskMin), highRiskMin: Number(riskThresholds.highRiskMin) }
      };
      const { data } = await axios.put(`${API_BASE}/api/settings`, payload, config);
      setGradeScale(data.settings.gradeScale);
      setRiskThresholds(data.settings.riskThresholds);
      setMessage('Settings saved. New values now apply across grading and risk prediction.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>Loading settings...</div>;

  return (
    <div>
      <h3 style={styles.sectionTitle}>⚙️ System Settings</h3>
      <p style={{ color: '#64748b', marginTop: '-10px', marginBottom: '20px', fontSize: '14px' }}>
        Configure the grading scale and risk-prediction cutoffs used across the whole system.
      </p>

      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}
      {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}

      {/* Grade Scale */}
      <div style={{ marginBottom: '30px' }}>
        <h4 style={styles.subTitle}>🎓 Grade Scale</h4>
        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 12px 0' }}>
          A grade applies when a student's percentage is greater than or equal to its minimum.
        </p>
        <div style={{ overflowX: 'auto', border: '1px solid #eef2f7', borderRadius: '12px' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Grade</th>
                <th style={styles.th}>Minimum %</th>
                <th style={styles.th}>GPA</th>
              </tr>
            </thead>
            <tbody>
              {gradeScale.map((t, i) => (
                <tr key={i}>
                  <td style={styles.td}>
                    <input value={t.grade} onChange={(e) => updateTier(i, 'grade', e.target.value)} style={{ ...styles.inputField, width: '80px' }} />
                  </td>
                  <td style={styles.td}>
                    <input type="number" min="0" max="100" value={t.min} onChange={(e) => updateTier(i, 'min', e.target.value)} style={{ ...styles.inputField, width: '100px' }} />
                  </td>
                  <td style={styles.td}>
                    <input type="number" min="0" max="4" step="0.01" value={t.gpa} onChange={(e) => updateTier(i, 'gpa', e.target.value)} style={{ ...styles.inputField, width: '100px' }} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risk Cutoffs */}
      <div style={{ marginBottom: '30px' }}>
        <h4 style={styles.subTitle}>🔮 Risk Prediction Cutoffs</h4>
        <p style={{ color: '#64748b', fontSize: '13px', margin: '0 0 12px 0' }}>
          Based on the predicted fail-probability (%). Below the medium cutoff is <strong>Low</strong> risk.
        </p>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          <div style={{ width: '220px' }}>
            <label style={styles.inputLabel}>Medium risk ≥ (%)</label>
            <input type="number" min="0" max="100" value={riskThresholds.mediumRiskMin}
              onChange={(e) => setRiskThresholds(p => ({ ...p, mediumRiskMin: e.target.value }))} style={styles.inputField} />
          </div>
          <div style={{ width: '220px' }}>
            <label style={styles.inputLabel}>High risk ≥ (%)</label>
            <input type="number" min="0" max="100" value={riskThresholds.highRiskMin}
              onChange={(e) => setRiskThresholds(p => ({ ...p, highRiskMin: e.target.value }))} style={styles.inputField} />
          </div>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving} style={{ ...styles.submitBtn, width: 'auto', opacity: saving ? 0.6 : 1 }}>
        {saving ? 'Saving...' : '💾 Save Settings'}
      </button>
    </div>
  );
};

export default SystemSettings;
