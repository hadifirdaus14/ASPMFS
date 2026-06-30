import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Import our view components
import ViewUsers from './adminViews/ViewUsers';
import CreateUser from './adminViews/CreateUser';
import ManageSubjects from './adminViews/ManageSubjects';
import SystemSettings from './adminViews/SystemSettings';

const AdminDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('users'); 
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [usersList, setUsersList] = useState([]);
  
  // --- STATES: Tab 1 (View Users Search) ---
  const [lecturerSearch, setLecturerSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  
  // --- STATES: Tab 2 (Create User) ---
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('Student'); 
  const [newMatricNumber, setNewMatricNumber] = useState('');

  // --- STATES: Tab 3 (Subject Creation & Search) ---
  const [courseCode, setCourseCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [selectedLecturer, setSelectedLecturer] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  
  // Search states specifically for the enrollment form
  const [subjectLecturerSearch, setSubjectLecturerSearch] = useState('');
  const [subjectStudentSearch, setSubjectStudentSearch] = useState('');

  // Fetch Users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const response = await axios.get('http://localhost:5000/api/users', config);
        setUsersList(response.data);
      } catch (err) { setError('Failed to fetch users.'); }
    };
    fetchUsers();
  }, [user.token]);

  // Handlers
  const deleteUser = async (id) => {
    if (window.confirm('Are you sure you want to remove this user from the system?')) {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        await axios.delete(`http://localhost:5000/api/users/${id}`, config);
        setUsersList(usersList.filter((u) => u._id !== id));
      } catch (err) { setError('Failed to delete user'); }
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setMessage(''); setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.post('http://localhost:5000/api/users/admin-create', {
        name: newUserName, email: newUserEmail, username: newUserUsername, 
        password: newUserPassword, role: newUserRole, 
        matricNumber: newUserRole === 'Student' ? newMatricNumber : undefined
      }, config);
      
      setUsersList([...usersList, response.data]);
      setMessage(`Successfully registered ${newUserRole}: ${newUserName}`);
      setNewUserName(''); setNewUserEmail(''); setNewUserUsername(''); 
      setNewUserPassword(''); setNewUserRole('Student'); setNewMatricNumber('');
    } catch (err) { 
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to create user'); 
    }
  };

  const handleStudentToggle = (studentId) => {
    if (selectedStudents.includes(studentId)) {
      setSelectedStudents(selectedStudents.filter(id => id !== studentId));
    } else {
      setSelectedStudents([...selectedStudents, studentId]);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setMessage(''); setError('');
    if (!selectedLecturer) return setError('Please assign a lecturer to this subject.');

    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      await axios.post('http://localhost:5000/api/subjects', {
        courseCode, name: subjectName, lecturerId: selectedLecturer, studentIds: []
      }, config);
      
      setMessage(`Subject ${courseCode} created successfully and users enrolled!`);
      setCourseCode(''); setSubjectName(''); setSelectedLecturer(''); setSelectedStudents([]);
      setSubjectLecturerSearch(''); setSubjectStudentSearch('');
    } catch (err) { setError(err.response?.data?.message || 'Failed to create subject'); }
  };

  // --- FILTER ARRAYS ---
  const lecturers = usersList.filter(u => u.role === 'Lecturer');
  const students = usersList.filter(u => u.role === 'Student');

  const filteredLecturers = lecturers.filter(u => u.name.toLowerCase().includes(lecturerSearch.toLowerCase()) || u.email.toLowerCase().includes(lecturerSearch.toLowerCase()) || u.username.toLowerCase().includes(lecturerSearch.toLowerCase()));
  const filteredStudents = students.filter(u => u.name.toLowerCase().includes(studentSearch.toLowerCase()) || u.email.toLowerCase().includes(studentSearch.toLowerCase()) || u.username.toLowerCase().includes(studentSearch.toLowerCase()));

  const formLecturers = lecturers.filter(u => u.name.toLowerCase().includes(subjectLecturerSearch.toLowerCase()) || u.email.toLowerCase().includes(subjectLecturerSearch.toLowerCase()));
  const formStudents = students.filter(u => u.name.toLowerCase().includes(subjectStudentSearch.toLowerCase()) || u.username.toLowerCase().includes(subjectStudentSearch.toLowerCase()));

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.layout}>

        {/* Sidebar Navigation */}
        <aside style={styles.sidebar}>
          <div style={styles.sidebarLabel}>Menu</div>
          <button onClick={() => {setActiveTab('users'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'users')}>👥 View Directory</button>
          <button onClick={() => {setActiveTab('create-user'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'create-user')}>➕ Register User</button>
          <button onClick={() => {setActiveTab('subjects'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'subjects')}>📚 Manage Subjects</button>
          <button onClick={() => {setActiveTab('settings'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'settings')}>⚙️ System Settings</button>
        </aside>

        {/* Main Content */}
        <main style={styles.content}>
          {/* Alert Banners */}
          {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}
          {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}

          {/* RENDER THE EXTRACTED VIEWS BASED ON STATE */}
          <div style={styles.viewContainer}>
        {activeTab === 'users' && (
          <ViewUsers 
            filteredLecturers={filteredLecturers} filteredStudents={filteredStudents}
            lecturerSearch={lecturerSearch} setLecturerSearch={setLecturerSearch}
            studentSearch={studentSearch} setStudentSearch={setStudentSearch}
            deleteUser={deleteUser} styles={styles}
          />
        )}

        {activeTab === 'create-user' && (
          <CreateUser 
            handleCreateUser={handleCreateUser} newUserName={newUserName} setNewUserName={setNewUserName}
            newUserEmail={newUserEmail} setNewUserEmail={setNewUserEmail} newUserUsername={newUserUsername} 
            setNewUserUsername={setNewUserUsername} newUserPassword={newUserPassword} setNewUserPassword={setNewUserPassword}
            newUserRole={newUserRole} setNewUserRole={setNewUserRole} newMatricNumber={newMatricNumber} 
            setNewMatricNumber={setNewMatricNumber} styles={styles}
          />
        )}

        {activeTab === 'subjects' && (
          <ManageSubjects 
            handleCreateSubject={handleCreateSubject} courseCode={courseCode} setCourseCode={setCourseCode}
            subjectName={subjectName} setSubjectName={setSubjectName} subjectLecturerSearch={subjectLecturerSearch} 
            setSubjectLecturerSearch={setSubjectLecturerSearch} selectedLecturer={selectedLecturer} 
            setSelectedLecturer={setSelectedLecturer} formLecturers={formLecturers} 
            subjectStudentSearch={subjectStudentSearch} setSubjectStudentSearch={setSubjectStudentSearch} 
            selectedStudents={selectedStudents} formStudents={formStudents} handleStudentToggle={handleStudentToggle} styles={styles}
          />
        )}

        {activeTab === 'settings' && (
          <SystemSettings user={user} styles={styles} />
        )}
          </div>
        </main>
      </div>
    </div>
  );
};

// --- ACADEMIC STYLES ---
const styles = {
  dashboardContainer: { marginTop: '4px' },
  layout: { display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' },
  sidebar: { width: '240px', flexShrink: 0, backgroundColor: '#ffffff', borderRadius: '18px', padding: '14px', border: '1px solid #eef2f7', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 18px 40px -24px rgba(124,58,237,0.3)', display: 'flex', flexDirection: 'column', gap: '5px', position: 'sticky', top: '20px' },
  sidebarLabel: { fontSize: '11px', fontWeight: '700', letterSpacing: '1.2px', textTransform: 'uppercase', color: '#94a3b8', padding: '6px 12px 10px' },
  content: { flex: 1, minWidth: '320px' },
  viewContainer: {
    backgroundColor: '#ffffff', borderRadius: '18px', padding: '30px', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 18px 40px -24px rgba(124,58,237,0.35)', border: '1px solid #eef2f7'
  },
  successBanner: {
    background: 'linear-gradient(135deg,#ecfdf5,#d1fae5)', color: '#065f46', padding: '14px 20px', borderRadius: '12px', marginBottom: '20px', borderLeft: '5px solid #10b981', fontSize: '14px'
  },
  errorBanner: {
    background: 'linear-gradient(135deg,#fef2f2,#fee2e2)', color: '#991b1b', padding: '14px 20px', borderRadius: '12px', marginBottom: '20px', borderLeft: '5px solid #ef4444', fontSize: '14px'
  },
  sectionTitle: { color: '#0f172a', marginTop: 0, marginBottom: '20px', fontSize: '23px', fontWeight: '800' },
  subTitle: { color: '#0f172a', fontSize: '18px', margin: '0 0 15px 0', paddingBottom: '8px', borderBottom: '2px solid #eef2f7', fontWeight: '700' },
  inputLabel: { display: 'block', fontWeight: '600', color: '#334155', marginBottom: '6px', fontSize: '13.5px' },
  inputField: { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', color: '#0f172a' },
  submitBtn: { width: '100%', padding: '12px 22px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#ffffff', border: 'none', borderRadius: '11px', fontWeight: '700', fontSize: '16px', cursor: 'pointer', marginTop: '10px', boxShadow: '0 10px 20px -10px rgba(124,58,237,0.65)' },
  deleteBtn: { backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fca5a5', padding: '6px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '700' },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' },
  th: { padding: '12px 15px', backgroundColor: '#f8fafc', color: '#475569', borderBottom: '2px solid #e2e8f0', fontWeight: '700' },
  td: { padding: '12px 15px', borderBottom: '1px solid #eef2f7', color: '#334155' }
};

const navBtnStyle = (isActive) => ({
  display: 'block', width: '100%', textAlign: 'left',
  padding: '12px 16px',
  background: isActive ? 'linear-gradient(135deg,#7c3aed,#a855f7)' : 'transparent',
  color: isActive ? '#ffffff' : '#475569',
  border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: isActive ? '700' : '600', fontSize: '14px',
  boxShadow: isActive ? '0 12px 22px -12px rgba(124,58,237,0.7)' : 'none', transition: 'all 0.2s ease'
});

export default AdminDashboard;