import React from 'react';

const CreateUser = ({
  handleCreateUser, newUserName, setNewUserName, newUserEmail, setNewUserEmail,
  newUserUsername, setNewUserUsername, newUserPassword, setNewUserPassword,
  newUserRole, setNewUserRole, newMatricNumber, setNewMatricNumber, styles
}) => {
  return (
    <div>
      <h3 style={styles.sectionTitle}>Register New User</h3>
      <p style={{ color: '#64748b', marginBottom: '25px', fontSize: '14px' }}>Add a new student, lecturer, or administrator to the platform.</p>
      
      <form onSubmit={handleCreateUser} style={{ maxWidth: '600px', backgroundColor: '#f8fafc', padding: '25px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <div style={{ marginBottom: '15px' }}>
          <label style={styles.inputLabel}>Full Legal Name</label>
          <input type="text" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} required placeholder="e.g., John Doe" style={styles.inputField} />
        </div>
        
        <div style={{ marginBottom: '15px' }}>
          <label style={styles.inputLabel}>University Email Address</label>
          <input type="email" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} required placeholder="e.g., name@university.edu" style={styles.inputField} />
        </div>
        
        <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
          <div style={{ flex: 1 }}>
            <label style={styles.inputLabel}>System Username</label>
            <input type="text" value={newUserUsername} onChange={(e) => setNewUserUsername(e.target.value)} required placeholder="e.g., johndoe99" style={styles.inputField} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={styles.inputLabel}>Initial Password</label>
            <input type="password" value={newUserPassword} onChange={(e) => setNewUserPassword(e.target.value)} required placeholder="Minimum 6 characters" style={styles.inputField} />
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '20px', marginBottom: '25px' }}>
          <div style={{ flex: 1 }}>
            <label style={styles.inputLabel}>Account Role</label>
            <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value)} style={styles.inputField}>
              <option value="Student">Student</option>
              <option value="Lecturer">Lecturer / Faculty</option>
              <option value="Admin">Administrator</option>
            </select>
          </div>
          
          {newUserRole === 'Student' && (
            <div style={{ flex: 1 }}>
              <label style={styles.inputLabel}>Matric Number</label>
              <input type="text" value={newMatricNumber} onChange={(e) => setNewMatricNumber(e.target.value)} required placeholder="e.g., A25EC0001" style={{ ...styles.inputField, border: '1px solid #3b82f6', backgroundColor: '#eff6ff' }} />
            </div>
          )}
        </div>

        <button type="submit" style={styles.submitBtn}>
          Create Account Profile
        </button>
      </form>
    </div>
  );
};

export default CreateUser;