import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

// Import view components
import SubjectList from './studentViews/SubjectList';
import TaskList from './studentViews/TaskList';
import AssessmentDetail from './studentViews/AssessmentDetail';
import QuizEngine from './studentViews/QuizEngine';
import CourseCatalog from './studentViews/CourseCatalog';
import StudentAnalytics from './studentViews/StudentAnalytics';
import StudyRecommendations from './studentViews/StudyRecommendations';
import StudentFeedback from './studentViews/StudentFeedback';

const StudentDashboard = ({ user }) => {
  // Main Tab Switcher
  const [activeTab, setActiveTab] = useState('enrolled'); 
  // Drill-down tracker for the 'enrolled' tab
  const [currentView, setCurrentView] = useState('subjects'); 
  
  const [subjects, setSubjects] = useState([]); 
  const [allSubjects, setAllSubjects] = useState([]); 
  const [selectedSubject, setSelectedSubject] = useState(null);
  
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [mySubmissions, setMySubmissions] = useState([]);
  const [expandedFeedbackId, setExpandedFeedbackId] = useState(null);
  
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [quizData, setQuizData] = useState([]); 
  const [quizAnswers, setQuizAnswers] = useState({}); 
  const [timeLeft, setTimeLeft] = useState(0); 
  const timerRef = useRef(null); 

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const subRes = await axios.get('http://localhost:5000/api/subjects', config);
        setSubjects(subRes.data);
        const histRes = await axios.get('http://localhost:5000/api/submissions/me', config);
        setMySubmissions(histRes.data);
        const allSubRes = await axios.get('http://localhost:5000/api/subjects/all', config);
        setAllSubjects(allSubRes.data);
      } catch (err) { 
        setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load dashboard data.'); 
      }
    };
    fetchData();
  }, [user.token]);

  // --- ENROLLMENT HANDLER ---
  const handleEnroll = async (subjectId) => {
    setMessage(''); setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.post(`http://localhost:5000/api/subjects/${subjectId}/enroll`, {}, config);
      
      setSubjects([...subjects, response.data.subject]);
      setMessage('Successfully enrolled in the course!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to enroll in subject');
    }
  };

  const handleSubjectClick = async (subject) => {
    setSelectedSubject(subject);
    setMessage(''); setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.get(`http://localhost:5000/api/assessments/subject/${subject._id}`, config);
      setTasks(response.data);
      setCurrentView('tasks'); 
    } catch (err) { setError('Failed to load assessments.'); }
  };

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setMessage(''); setError('');
    setCurrentView('assessment-detail'); 
  };

  const startQuizEngine = (quiz) => {
    const scrambledQuestions = quiz.questions.map((q, qIndex) => {
      const optionsWithOriginalIndex = q.options.map((text, idx) => ({ text, originalIndex: idx }));
      return { ...q, originalQuestionIndex: qIndex, shuffledOptions: optionsWithOriginalIndex.sort(() => Math.random() - 0.5) };
    }).sort(() => Math.random() - 0.5); 

    setQuizData(scrambledQuestions);
    setQuizAnswers({});
    const totalSeconds = (quiz.timeLimit || 30) * 60;
    setTimeLeft(totalSeconds);
    
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); handleQuizSubmit(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    setCurrentView('take-quiz');
  };

  useEffect(() => { return () => { if (timerRef.current) clearInterval(timerRef.current); }; }, []);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleQuizOptionSelect = (originalQIndex, originalOptIndex) => setQuizAnswers({ ...quizAnswers, [originalQIndex]: originalOptIndex });

  const handleQuizSubmit = async (isAutoSubmit = false) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setMessage(''); setError('');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.post(`http://localhost:5000/api/submissions/${selectedTask._id}/quiz`, { answers: quizAnswers }, config);
      setMessage(isAutoSubmit ? 'Time is up! Quiz auto-submitted.' : 'Quiz submitted and auto-graded successfully!');
      const newSubmission = response.data.submission || response.data;
      newSubmission.assessment = selectedTask; 
      setMySubmissions([newSubmission, ...mySubmissions]);
      setTimeout(() => { setCurrentView('assessment-detail'); setMessage(''); }, 2500);
    } catch (err) { setError(err.response?.data?.message || 'Failed to submit quiz'); }
  };

  const handleFileSubmit = async (e) => {
    e.preventDefault();
    setMessage(''); setError('');
    if (!file) return setError('Please select a file.');

    // --- NEW: Client-side Security Check ---
    const allowedTypes = (selectedTask.allowedFileTypes || '.pdf, .docx').split(',').map(ext => ext.trim().toLowerCase());
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (!allowedTypes.includes(fileExtension) && allowedTypes.length > 0 && allowedTypes[0] !== '') {
      return setError(`Invalid file type. Please upload one of the following: ${allowedTypes.join(', ')}`);
    }
    // ----------------------------------------

    const formData = new FormData();
    formData.append('assessmentFile', file);
    
    try {
      const config = { headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${user.token}` } };
      const response = await axios.post(`http://localhost:5000/api/submissions/${selectedTask._id}`, formData, config);
      setMessage('Work submitted successfully!');
      setFile(null);
      const newSubmission = response.data.submission || response.data;
      newSubmission.assessment = selectedTask;
      setMySubmissions([newSubmission, ...mySubmissions]);
      setTimeout(() => { setMessage(''); }, 3000);
    } catch (err) { 
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to submit work'); 
    }
  };

  const existingSubmission = selectedTask ? mySubmissions.find(sub => (sub.assessment?._id || sub.assessment) === selectedTask._id) : null;
  const enrolledSubjectIds = subjects.map(sub => sub._id);

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.layout}>

        {/* Sidebar Navigation */}
        <aside style={styles.sidebar}>
          <div style={styles.sidebarLabel}>Menu</div>
          <button onClick={() => {setActiveTab('enrolled'); setCurrentView('subjects'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'enrolled')}>🏠 Enrolled Courses</button>
          <button onClick={() => {setActiveTab('catalog'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'catalog')}>➕ Register Subject</button>
          <button onClick={() => {setActiveTab('analytics'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'analytics')}>📊 Analytics</button>
          <button onClick={() => {setActiveTab('recommendations'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'recommendations')}>💡 Study Recommendations</button>
          <button onClick={() => {setActiveTab('feedback'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'feedback')}>📨 Feedback</button>
        </aside>

        {/* Main Content */}
        <main style={styles.content}>
      {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}
      {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}

      {/* --- TAB 1: REGISTER SUBJECT (CATALOG) --- */}
      {activeTab === 'catalog' && (
        <div style={styles.viewContainer}>
          <CourseCatalog allSubjects={allSubjects} enrolledSubjectIds={enrolledSubjectIds} handleEnroll={handleEnroll} styles={styles} />
        </div>
      )}

      {/* --- TAB 2: ENROLLED COURSES (DRILL-DOWN VIEWS) --- */}
      {activeTab === 'enrolled' && (
        <div>
          {/* DYNAMIC HEADER & BACK BUTTON */}
          {currentView !== 'take-quiz' && (
            <div style={styles.headerBox}>
              <h3 style={styles.headerTitle}>
                {currentView === 'subjects' && "🎓 Your Active Courses"}
                {currentView === 'tasks' && `📂 Assessments: ${selectedSubject?.courseCode}`}
                {currentView === 'assessment-detail' && `📄 ${selectedTask?.title}`}
              </h3>
              
              {currentView !== 'subjects' && (
                <button onClick={() => { 
                  if (currentView === 'tasks') setCurrentView('subjects'); 
                  if (currentView === 'assessment-detail') setCurrentView('tasks'); 
                }} style={styles.backBtn}>
                  &larr; Return
                </button>
              )}
            </div>
          )}

          {/* RENDER THE EXTRACTED VIEWS */}
          <div style={currentView !== 'take-quiz' ? styles.viewContainer : {}}>
            
            {currentView === 'subjects' && <SubjectList subjects={subjects} onSubjectClick={handleSubjectClick} styles={styles} />}
            
            {currentView === 'tasks' && <TaskList tasks={tasks} mySubmissions={mySubmissions} onTaskClick={handleTaskClick} styles={styles} />}
            
            {currentView === 'assessment-detail' && selectedTask && (
              <AssessmentDetail selectedTask={selectedTask} existingSubmission={existingSubmission} handleFileSubmit={handleFileSubmit} setFile={setFile} startQuizEngine={startQuizEngine} expandedFeedbackId={expandedFeedbackId} setExpandedFeedbackId={setExpandedFeedbackId} styles={styles} />
            )}

            {currentView === 'take-quiz' && (
              <QuizEngine selectedTask={selectedTask} timeLeft={timeLeft} formatTime={formatTime} quizData={quizData} quizAnswers={quizAnswers} handleQuizOptionSelect={handleQuizOptionSelect} handleQuizSubmit={handleQuizSubmit} styles={styles} />
            )}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <StudentAnalytics user={user} styles={styles} />
      )}

      {activeTab === 'recommendations' && (
        <div style={styles.viewContainer}>
          <StudyRecommendations user={user} styles={styles} />
        </div>
      )}

      {activeTab === 'feedback' && (
        <div style={styles.viewContainer}>
          <StudentFeedback user={user} styles={styles} />
        </div>
      )}
        </main>
      </div>
    </div>
  );
};

// --- ACADEMIC STYLES ---
const styles = {
  dashboardContainer: { marginTop: '4px' },
  layout: { display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' },
  sidebar: { width: '240px', flexShrink: 0, backgroundColor: '#ffffff', borderRadius: '18px', padding: '14px', border: '1px solid #eef2f7', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 18px 40px -24px rgba(14,165,233,0.3)', display: 'flex', flexDirection: 'column', gap: '5px', position: 'sticky', top: '20px' },
  sidebarLabel: { fontSize: '11px', fontWeight: '700', letterSpacing: '1.2px', textTransform: 'uppercase', color: '#94a3b8', padding: '6px 12px 10px' },
  content: { flex: 1, minWidth: '320px' },
  sectionTitle: { margin: '0 0 5px 0', color: '#0f172a', fontSize: '24px', fontWeight: '800' },
  viewContainer: { backgroundColor: '#ffffff', borderRadius: '18px', padding: '30px', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 18px 40px -24px rgba(14,165,233,0.35)', border: '1px solid #eef2f7' },

  successBanner: { background: 'linear-gradient(135deg,#ecfdf5,#d1fae5)', color: '#065f46', padding: '14px 20px', borderRadius: '12px', marginBottom: '20px', borderLeft: '5px solid #10b981', fontSize: '14px' },
  errorBanner: { background: 'linear-gradient(135deg,#fef2f2,#fee2e2)', color: '#991b1b', padding: '14px 20px', borderRadius: '12px', marginBottom: '20px', borderLeft: '5px solid #ef4444', fontSize: '14px' },

  headerBox: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', padding: '20px 24px', backgroundColor: '#ffffff', borderRadius: '16px', borderLeft: '6px solid #0ea5e9', border: '1px solid #eef2f7', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 14px 30px -22px rgba(14,165,233,0.4)' },
  headerTitle: { margin: 0, color: '#0f172a', fontSize: '22px', fontWeight: '800' },
  backBtn: { padding: '9px 16px', backgroundColor: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '10px', cursor: 'pointer', fontWeight: '700', fontSize: '14px', transition: 'all 0.2s ease' },

  subTitle: { color: '#0f172a', fontSize: '18px', margin: '0 0 15px 0', paddingBottom: '8px', borderBottom: '2px solid #eef2f7', fontWeight: '700' },
  card: { padding: '24px', backgroundColor: '#ffffff', border: '1px solid #eef2f7', borderRadius: '16px', cursor: 'pointer', boxShadow: '0 1px 2px rgba(15,23,42,0.04), 0 14px 30px -20px rgba(14,165,233,0.3)', transition: 'transform 0.2s, box-shadow 0.2s' },
  cardTitle: { margin: '0 0 8px 0', color: '#0f172a', fontSize: '18px', fontWeight: '700' },
  cardSubtitle: { margin: 0, color: '#64748b', fontSize: '14px' },

  badgeQuiz: { padding: '4px 11px', backgroundColor: '#e0f2fe', color: '#0369a1', fontSize: '12px', borderRadius: '20px', fontWeight: '700', marginRight: '10px', border: '1px solid #bae6fd' },
  badgeFile: { padding: '4px 11px', backgroundColor: '#eef2ff', color: '#4338ca', fontSize: '12px', borderRadius: '20px', fontWeight: '700', marginRight: '10px', border: '1px solid #c7d2fe' },

  panel: { backgroundColor: '#ffffff', padding: '25px', borderRadius: '16px', border: '1px solid #eef2f7', marginBottom: '20px', boxShadow: '0 1px 2px rgba(15,23,42,0.04)' },
  inputLabel: { display: 'block', fontWeight: '600', color: '#334155', marginBottom: '8px', fontSize: '13.5px' },
  inputField: { width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', backgroundColor: '#f8fafc', color: '#0f172a' },

  primaryBtn: { padding: '12px 24px', background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', color: '#ffffff', border: 'none', borderRadius: '11px', fontWeight: '700', fontSize: '16px', cursor: 'pointer', boxShadow: '0 10px 20px -10px rgba(14,165,233,0.7)' },
  quizBtn: { padding: '14px 28px', background: 'linear-gradient(135deg,#0284c7,#0ea5e9)', color: '#ffffff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '16px', cursor: 'pointer', boxShadow: '0 12px 24px -12px rgba(2, 132, 199, 0.6)' }
};

const navBtnStyle = (isActive) => ({
  display: 'block', width: '100%', textAlign: 'left',
  padding: '12px 16px',
  background: isActive ? 'linear-gradient(135deg,#0ea5e9,#38bdf8)' : 'transparent',
  color: isActive ? '#ffffff' : '#475569',
  border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: isActive ? '700' : '600', fontSize: '14px',
  boxShadow: isActive ? '0 12px 22px -12px rgba(14,165,233,0.7)' : 'none', transition: 'all 0.2s ease'
});

export default StudentDashboard;