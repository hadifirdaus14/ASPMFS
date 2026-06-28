import React from 'react';

const ViewUsers = ({ 
  filteredLecturers, filteredStudents, lecturerSearch, setLecturerSearch, 
  studentSearch, setStudentSearch, deleteUser, styles 
}) => {
  return (
    <div>
      <h3 style={styles.sectionTitle}>System Directory</h3>
      
      {/* Lecturers Section */}
      <div style={{ marginBottom: '50px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h4 style={styles.subTitle}>Faculty / Lecturers ({filteredLecturers.length})</h4>
          <input type="text" placeholder="🔍 Search faculty..." value={lecturerSearch} onChange={(e) => setLecturerSearch(e.target.value)} style={{ ...styles.inputField, width: '250px' }} />
        </div>
        
        {filteredLecturers.length === 0 ? <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>No faculty members found.</p> : (
          <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
            <table style={styles.table}>
              <thead><tr><th style={styles.th}>Name</th><th style={styles.th}>Email</th><th style={styles.th}>Username</th><th style={styles.th}>Action</th></tr></thead>
              <tbody>
                {filteredLecturers.map((u) => (
                  <tr key={u._id}>
                    <td style={styles.td}><strong>{u.name}</strong></td><td style={styles.td}>{u.email}</td><td style={styles.td}>{u.username}</td>
                    <td style={styles.td}><button onClick={() => deleteUser(u._id)} style={styles.deleteBtn}>Revoke Access</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Students Section */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h4 style={styles.subTitle}>Enrolled Students ({filteredStudents.length})</h4>
          <input type="text" placeholder="🔍 Search students..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} style={{ ...styles.inputField, width: '250px' }} />
        </div>
        
        {filteredStudents.length === 0 ? <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>No students found.</p> : (
          <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
            <table style={styles.table}>
              <thead><tr><th style={styles.th}>Name</th><th style={styles.th}>Email</th><th style={styles.th}>Username</th><th style={styles.th}>Action</th></tr></thead>
              <tbody>
                {filteredStudents.map((u) => (
                  <tr key={u._id}>
                    <td style={styles.td}><strong>{u.name}</strong></td><td style={styles.td}>{u.email}</td><td style={styles.td}>{u.username}</td>
                    <td style={styles.td}><button onClick={() => deleteUser(u._id)} style={styles.deleteBtn}>Revoke Access</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewUsers;