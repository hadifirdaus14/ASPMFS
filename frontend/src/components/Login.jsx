import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/users/login', {
        username,
        password,
      });

      localStorage.setItem('userInfo', JSON.stringify(response.data));
      navigate('/dashboard');
      
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid username or password');
      setIsLoading(false);
    }
  };

  return (
    <div style={styles.pageBackground}>
      <div style={styles.loginCard}>
        
        {/* Header Section */}
        <div style={styles.headerContainer}>
          <div style={styles.logoBadge}>🎓</div>
          <h1 style={styles.systemTitle}>ASPMFS Portal</h1>
          <p style={styles.systemSubtitle}>Automated Student Performance System</p>
        </div>

        {/* Error Message */}
        {error && (
          <div style={styles.errorBox}>
            <p style={styles.errorText}>{error}</p>
          </div>
        )}
        
        {/* Login Form */}
        <form onSubmit={handleLogin}>
          <div style={styles.inputGroup}>
            <label style={styles.inputLabel}>Username</label>
            <input
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              placeholder="Enter your username"
              style={styles.inputField}
            />
          </div>
          
          <div style={styles.inputGroup}>
            <label style={styles.inputLabel}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
              style={styles.inputField}
            />
          </div>
          
          <button
            type="submit"
            disabled={isLoading}
            style={{
              ...styles.submitButton,
              background: isLoading ? '#94a3b8' : 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? 'Authenticating...' : 'Sign In →'}
          </button>
        </form>

        {/* Footer */}
        <div style={styles.footerContainer}>
          <p style={styles.footerText}>Secure University Access</p>
        </div>

      </div>
    </div>
  );
};

// --- ACADEMIC UI STYLES ---
const styles = {
  pageBackground: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    // A cheerful, modern academic gradient
    backgroundImage: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 45%, #0ea5e9 100%)',
    fontFamily: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    padding: '20px',
  },
  loginCard: {
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: '420px',
    borderRadius: '20px',
    padding: '42px',
    boxShadow: '0 30px 60px -20px rgba(15, 23, 42, 0.4)',
    borderTop: '5px solid transparent',
    backgroundClip: 'padding-box',
  },
  headerContainer: {
    textAlign: 'center',
    marginBottom: '35px',
  },
  logoBadge: {
    width: '74px',
    height: '74px',
    margin: '0 auto 16px',
    borderRadius: '22px',
    background: 'linear-gradient(135deg, #4f46e5, #0ea5e9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '38px',
    lineHeight: '1',
    boxShadow: '0 14px 28px -10px rgba(79, 70, 229, 0.6)',
  },
  systemTitle: {
    margin: '0 0 8px 0',
    fontSize: '25px',
    color: '#0f172a',
    fontWeight: '800',
    letterSpacing: '-0.5px',
    fontFamily: '"Poppins", "Inter", sans-serif',
  },
  systemSubtitle: {
    margin: 0,
    fontSize: '14px',
    color: '#666666',
    fontWeight: '500',
  },
  errorBox: {
    backgroundColor: '#fff0f0',
    borderLeft: '4px solid #dc3545',
    padding: '12px 15px',
    marginBottom: '20px',
    borderRadius: '4px',
  },
  errorText: {
    margin: 0,
    color: '#dc3545',
    fontSize: '14px',
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: '20px',
  },
  inputLabel: {
    display: 'block',
    marginBottom: '8px',
    fontSize: '14px',
    color: '#333333',
    fontWeight: '600',
  },
  inputField: {
    width: '100%',
    padding: '12px 15px',
    border: '1px solid #ced4da',
    borderRadius: '6px',
    fontSize: '15px',
    color: '#333333',
    boxSizing: 'border-box',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  submitButton: {
    width: '100%',
    padding: '14px',
    color: '#ffffff',
    border: 'none',
    borderRadius: '11px',
    fontSize: '16px',
    fontWeight: '700',
    marginTop: '10px',
    boxShadow: '0 12px 24px -10px rgba(79, 70, 229, 0.6)',
    transition: 'filter 0.2s, transform 0.15s',
  },
  footerContainer: {
    marginTop: '30px',
    textAlign: 'center',
    borderTop: '1px solid #eeeeee',
    paddingTop: '20px',
  },
  footerText: {
    margin: 0,
    fontSize: '12px',
    color: '#999999',
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: '1px',
  }
};

export default Login;