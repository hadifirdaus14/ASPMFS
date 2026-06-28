import React, { useState, useEffect } from 'react';
import axios from 'axios';

// Import view components
import WorkspaceHome from './lecturerViews/WorkspaceHome';
import CreateAssessment from './lecturerViews/CreateAssessment';
import ReviewAndGrade from './lecturerViews/ReviewAndGrade';
import LecturerAnalytics from './lecturerViews/LecturerAnalytics';
import EnterMarks from './lecturerViews/EnterMarks';
import FeedbackCenter from './lecturerViews/FeedbackCenter';
import ReportCenter from './lecturerViews/ReportCenter';
import ValidateMarks from './lecturerViews/ValidateMarks';

const LecturerDashboard = ({ user }) => {
  const [activeTab, setActiveTab] = useState('home');
  const [subjects, setSubjects] = useState([]);
  
  const [expandedSubject, setExpandedSubject] = useState(null);
  const [subjectTasks, setSubjectTasks] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // --- GENERAL TASK STATES ---
  const [assessmentType, setAssessmentType] = useState('File'); 
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskSubjectId, setTaskSubjectId] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskWeightage, setTaskWeightage] = useState('');
  const [taskMaxMarks, setTaskMaxMarks] = useState(''); // Manual (physical) full marks
  
  // --- NEW: DUAL FILE STATES ---
  const [rubricFile, setRubricFile] = useState(null);
  const [questionFile, setQuestionFile] = useState(null); 
  const [allowedFileTypes, setAllowedFileTypes] = useState('.pdf, .docx'); // Default suggestion

  // --- QUIZ SPECIFIC STATES ---
  const [quizTimeLimit, setQuizTimeLimit] = useState('');
  const [quizQuestions, setQuizQuestions] = useState([
    { questionText: '', options: ['', '', '', ''], correctAnswerIndex: 0 }
  ]);

  // Review & Grading States
  const [reviewSubjectId, setReviewSubjectId] = useState('');
  const [reviewTasks, setReviewTasks] = useState([]);
  const [selectedReviewTask, setSelectedReviewTask] = useState('');
  const [studentSubmissions, setStudentSubmissions] = useState([]);
  const [isGrading, setIsGrading] = useState(false);
  const [activeManualGradeId, setActiveManualGradeId] = useState(null);
  const [manualScore, setManualScore] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [expandedBreakdownId, setExpandedBreakdownId] = useState(null);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const response = await axios.get('http://localhost:5000/api/subjects', config);
        setSubjects(response.data);
      } catch (err) { setError('Failed to fetch subjects'); }
    };
    fetchSubjects();
  }, [user.token]);

  useEffect(() => {
    if (!reviewSubjectId) return setReviewTasks([]);
    const fetchTasks = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const response = await axios.get(`http://localhost:5000/api/assessments/subject/${reviewSubjectId}`, config);
        setReviewTasks(response.data);
      } catch (err) { setError('Failed to load tasks'); }
    };
    fetchTasks();
  }, [reviewSubjectId, user.token]);

  useEffect(() => {
    if (!selectedReviewTask) return setStudentSubmissions([]);
    const fetchSubmissions = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        const response = await axios.get(`http://localhost:5000/api/submissions/task/${selectedReviewTask}`, config);
        setStudentSubmissions(response.data);
      } catch (err) { setError('Failed to load submissions'); }
    };
    fetchSubmissions();
  }, [selectedReviewTask, user.token]);

  const handleSubjectClick = async (subjectId) => {
    if (expandedSubject === subjectId) { setExpandedSubject(null); setSubjectTasks([]); return; }
    setExpandedSubject(subjectId);
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.get(`http://localhost:5000/api/assessments/subject/${subjectId}`, config);
      setSubjectTasks(response.data);
    } catch (err) { setError('Failed to load tasks for this subject.'); }
  };

  const addQuestion = () => setQuizQuestions([...quizQuestions, { questionText: '', options: ['', '', '', ''], correctAnswerIndex: 0 }]);
  const removeQuestion = (indexToRemove) => setQuizQuestions(quizQuestions.filter((_, idx) => idx !== indexToRemove));
  
  const handleQuestionChange = (qIndex, field, value) => {
    const updatedQuestions = [...quizQuestions];
    updatedQuestions[qIndex][field] = value;
    setQuizQuestions(updatedQuestions);
  };

  const handleOptionChange = (qIndex, optIndex, value) => {
    const updatedQuestions = [...quizQuestions];
    updatedQuestions[qIndex].options[optIndex] = value;
    setQuizQuestions(updatedQuestions);
  };

  // const handleCreateAssessment = async (e) => {
  //   e.preventDefault();
  //   setMessage(''); setError('');
  //   const config = { headers: { Authorization: `Bearer ${user.token}` } };

  //   try {
  //     if (assessmentType === 'File') {
  //       if (!editingTaskId && !rubricFile) return setError('Please upload a rubric file.');
  //       if (!editingTaskId && !questionFile) return setError('Please upload the assessment questions file.');

  //       const formData = new FormData();
  //       formData.append('title', taskTitle); 
  //       formData.append('description', taskDescription);
  //       formData.append('subjectId', taskSubjectId); 
  //       formData.append('dueDate', taskDueDate);
  //       formData.append('allowedFileTypes', allowedFileTypes);

  //       if (rubricFile) formData.append('rubricFile', rubricFile);
  //       if (questionFile) formData.append('questionFile', questionFile); 

  //       config.headers['Content-Type'] = 'multipart/form-data';
        
  //       // SWITCH: PUT vs POST
  //       if (editingTaskId) {
  //         await axios.put(`http://localhost:5000/api/assessments/task/${editingTaskId}`, formData, config);
  //       } else {
  //         await axios.post('http://localhost:5000/api/assessments/task', formData, config);
  //       }
        
  //     } else {
  //       if (!quizTimeLimit) return setError('Please set a time limit for the quiz.');
        
  //       const quizPayload = {
  //         title: taskTitle, description: taskDescription, subjectId: taskSubjectId, 
  //         dueDate: taskDueDate, timeLimit: Number(quizTimeLimit), questions: quizQuestions
  //       };

  //       // SWITCH: PUT vs POST
  //       if (editingTaskId) {
  //         await axios.put(`http://localhost:5000/api/assessments/quiz/${editingTaskId}`, quizPayload, config);
  //       } else {
  //         await axios.post('http://localhost:5000/api/assessments/quiz', quizPayload, config);
  //       }
  //     }

  //     setMessage(editingTaskId ? 'Assessment updated successfully!' : `${assessmentType} Assessment created successfully!`);
      
  //     // Reset forms and return home
  //     cancelEdit(); 
  //     // Manually trigger a UI refresh of the subject list by simulating a click
  //     if (taskSubjectId) handleSubjectClick(taskSubjectId);

  //   } catch (err) { setError(err.response?.data?.error || err.response?.data?.message || 'Failed to save assessment'); }
  // };

  const handleGradeSubmission = async (submissionId) => {
    setMessage(''); setError(''); setIsGrading(true); 
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.put(`http://localhost:5000/api/submissions/${submissionId}/grade`, {}, config);
      setStudentSubmissions(studentSubmissions.map(sub => sub._id === submissionId ? response.data.submission : sub));
      setMessage('Successfully graded by AI Engine!');
    } catch (err) { setError(err.response?.data?.error || err.response?.data?.message || 'AI Grading failed.'); } finally { setIsGrading(false); }
  };

  const handleManualGradeSubmit = async (submissionId) => {
    setMessage(''); setError('');
    if (manualScore === '' || manualScore < 0 || manualScore > 100) return setError('Please enter a valid score between 0 and 100.');
    try {
      const config = { headers: { Authorization: `Bearer ${user.token}` } };
      const response = await axios.put(`http://localhost:5000/api/submissions/${submissionId}/grade-manual`, { score: Number(manualScore), lecturerNotes: manualNotes }, config);
      setStudentSubmissions(studentSubmissions.map(sub => sub._id === submissionId ? response.data.submission : sub));
      setMessage('Manual grade saved successfully!'); setActiveManualGradeId(null); setManualScore(''); setManualNotes('');
    } catch (err) { setError(err.response?.data?.message || 'Manual Grading failed.'); }
  };

  // --- HANDLER: DELETE ASSESSMENT ---
  const handleDeleteTask = async (taskId) => {
    if (window.confirm("Are you sure you want to delete this assessment? All associated student submissions will also be deleted. This cannot be undone.")) {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` } };
        await axios.delete(`http://localhost:5000/api/assessments/${taskId}`, config);
        
        // Remove from UI
        setSubjectTasks(subjectTasks.filter(task => task._id !== taskId));
        setMessage('Assessment deleted successfully.');
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to delete assessment');
      }
    }
  };

  // --- HANDLER: EDIT ASSESSMENT (Loads data into Create tab) ---
  const handleEditTask = (task) => {
    setEditingTaskId(task._id);
    setAssessmentType(task.assessmentType);
    setTaskTitle(task.title);
    setTaskDescription(task.description);
    setTaskSubjectId(task.subject);
    setTaskWeightage(task.weightage || '');
    
    // Format date for datetime-local input
    if (task.dueDate) {
      const formattedDate = new Date(task.dueDate).toISOString().slice(0, 16);
      setTaskDueDate(formattedDate);
    }

    if (task.assessmentType === 'Quiz') {
      setQuizTimeLimit(task.timeLimit);
      setQuizQuestions(task.questions);
    }

    if (task.assessmentType === 'Manual') {
      setTaskMaxMarks(task.maxMarks || '');
    }

    // Switch to the Create Assessment tab to edit
    setActiveTab('tasks');
    setMessage('Edit mode active. Note: If you are editing a File assessment, you must re-upload your files before saving.');
  };

  // --- 1. NEW HELPER: Clear all form fields without showing a "Canceled" message ---
  const resetAssessmentForm = () => {
    setEditingTaskId(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskSubjectId('');
    setTaskDueDate('');
    setRubricFile(null);
    setQuestionFile(null);
    setAllowedFileTypes('.pdf, .docx');
    setQuizTimeLimit('');
    setQuizQuestions([{ questionText: '', options: ['', '', '', ''], correctAnswerIndex: 0 }]);
    setTaskDueDate('');
    setTaskWeightage('');
    setTaskMaxMarks('');

    // Clear file inputs in the DOM
    if (document.getElementById('rubricInput')) document.getElementById('rubricInput').value = '';
    if (document.getElementById('questionInput')) document.getElementById('questionInput').value = '';
  };

  // --- 2. UPDATED CANCEL HANDLER: Use the helper then show the cancel message ---
  const cancelEdit = () => {
    resetAssessmentForm();
    setActiveTab('home');
    setMessage('Edit cancelled.');
    setTimeout(() => setMessage(''), 3000);
  };

  // --- 3. UPDATED SUBMIT HANDLER: Use the helper but show a SUCCESS message ---
  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    setMessage(''); setError('');
    const config = { headers: { Authorization: `Bearer ${user.token}` } };

    try {
      if (assessmentType === 'File') {
        // Files are only mandatory if we are NOT editing
        if (!editingTaskId && !rubricFile) return setError('Please upload a rubric file.');
        if (!editingTaskId && !questionFile) return setError('Please upload the assessment questions file.');

        const formData = new FormData();
        formData.append('title', taskTitle); 
        formData.append('description', taskDescription);
        formData.append('subjectId', taskSubjectId); 
        formData.append('dueDate', taskDueDate);
        formData.append('allowedFileTypes', allowedFileTypes);
        formData.append('weightage', taskWeightage);

        if (rubricFile) formData.append('rubricFile', rubricFile);
        if (questionFile) formData.append('questionFile', questionFile); 

        config.headers['Content-Type'] = 'multipart/form-data';
        
        if (editingTaskId) {
          await axios.put(`http://localhost:5000/api/assessments/task/${editingTaskId}`, formData, config);
        } else {
          await axios.post('http://localhost:5000/api/assessments/task', formData, config);
        }
        
      } else if (assessmentType === 'Manual') {
        if (!taskMaxMarks || Number(taskMaxMarks) < 1) return setError('Please set the full marks for this exam.');

        const manualPayload = {
          title: taskTitle, description: taskDescription, subjectId: taskSubjectId,
          dueDate: taskDueDate, weightage: Number(taskWeightage), maxMarks: Number(taskMaxMarks)
        };

        if (editingTaskId) {
          await axios.put(`http://localhost:5000/api/assessments/manual/${editingTaskId}`, manualPayload, config);
        } else {
          await axios.post('http://localhost:5000/api/assessments/manual', manualPayload, config);
        }
      } else {
        if (!quizTimeLimit) return setError('Please set a time limit for the quiz.');

        const quizPayload = {
          title: taskTitle, description: taskDescription, subjectId: taskSubjectId,
          dueDate: taskDueDate, timeLimit: Number(quizTimeLimit), questions: quizQuestions,
          weightage: Number(taskWeightage)
        };

        if (editingTaskId) {
          await axios.put(`http://localhost:5000/api/assessments/quiz/${editingTaskId}`, quizPayload, config);
        } else {
          await axios.post('http://localhost:5000/api/assessments/quiz', quizPayload, config);
        }
      }

      // 🔥 FIX: Set the Success message FIRST
      const successMsg = editingTaskId ? 'Assessment updated successfully!' : 'Assessment created successfully!';
      
      // Reset the form fields
      resetAssessmentForm(); 
      
      // Return to the home tab
      setActiveTab('home');
      
      // Display the success message (this now won't be overwritten by "canceled")
      setMessage(successMsg);
      
      // Refresh the list if a subject was selected
      if (taskSubjectId) handleSubjectClick(taskSubjectId);

    } catch (err) { 
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to save assessment'); 
    }
  };

  return (
    <div style={styles.dashboardContainer}>
      <div style={styles.layout}>

        {/* Sidebar Navigation */}
        <aside style={styles.sidebar}>
          <div style={styles.sidebarLabel}>Menu</div>
          <button onClick={() => {setActiveTab('home'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'home')}>🏠 Workspace Home</button>
          <button onClick={() => {setActiveTab('tasks'); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'tasks')}>📝 Create Assessment</button>
          <button onClick={() => {setActiveTab('review'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'review', true)}>⚖️ Review & Grade</button>
          <button onClick={() => {setActiveTab('validate'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'validate')}>✅ Validate Marks</button>
          <button onClick={() => {setActiveTab('marks'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'marks')}>✍️ Enter Physical Marks</button>
          <button onClick={() => {setActiveTab('feedback'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'feedback', true)}>💬 Feedback</button>
          <button onClick={() => {setActiveTab('reports'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'reports')}>📄 Reports</button>
          <button onClick={() => {setActiveTab('analytics'); resetAssessmentForm(); setMessage(''); setError('');}} style={navBtnStyle(activeTab === 'analytics')}>📈 Performance Analytics</button>
        </aside>

        {/* Main Content */}
        <main style={styles.content}>
          {error && <div style={styles.errorBanner}><strong>Error:</strong> {error}</div>}
          {message && <div style={styles.successBanner}><strong>Success:</strong> {message}</div>}

          <div style={styles.viewContainer}>
        {activeTab === 'home' && (
          <WorkspaceHome 
            subjects={subjects} expandedSubject={expandedSubject} handleSubjectClick={handleSubjectClick} subjectTasks={subjectTasks}  
            onEditTask={handleEditTask} onDeleteTask={handleDeleteTask} styles={styles}
          />
        )}

        {activeTab === 'tasks' && (
          <CreateAssessment 
            subjects={subjects} handleCreateAssessment={handleCreateAssessment} taskSubjectId={taskSubjectId} setTaskSubjectId={setTaskSubjectId}
            assessmentType={assessmentType} setAssessmentType={setAssessmentType} taskTitle={taskTitle} setTaskTitle={setTaskTitle}
            taskDescription={taskDescription} setTaskDescription={setTaskDescription} taskDueDate={taskDueDate} setTaskDueDate={setTaskDueDate}
            setRubricFile={setRubricFile} setQuestionFile={setQuestionFile} allowedFileTypes={allowedFileTypes} setAllowedFileTypes={setAllowedFileTypes}// Passed down to view
            quizTimeLimit={quizTimeLimit} setQuizTimeLimit={setQuizTimeLimit} quizQuestions={quizQuestions} 
            isEditing={!!editingTaskId} cancelEdit={cancelEdit} taskWeightage={taskWeightage} setTaskWeightage={setTaskWeightage}
            taskMaxMarks={taskMaxMarks} setTaskMaxMarks={setTaskMaxMarks}
            removeQuestion={removeQuestion} handleQuestionChange={handleQuestionChange} handleOptionChange={handleOptionChange} addQuestion={addQuestion} styles={styles}
          />
        )}

        {activeTab === 'review' && (
          <ReviewAndGrade 
            subjects={subjects} reviewSubjectId={reviewSubjectId} setReviewSubjectId={setReviewSubjectId} 
            setSelectedReviewTask={setSelectedReviewTask} selectedReviewTask={selectedReviewTask} reviewTasks={reviewTasks} 
            studentSubmissions={studentSubmissions} activeManualGradeId={activeManualGradeId} setActiveManualGradeId={setActiveManualGradeId} 
            manualScore={manualScore} setManualScore={setManualScore} manualNotes={manualNotes} setManualNotes={setManualNotes} 
            handleManualGradeSubmit={handleManualGradeSubmit} handleGradeSubmission={handleGradeSubmission} 
            isGrading={isGrading} expandedBreakdownId={expandedBreakdownId} setExpandedBreakdownId={setExpandedBreakdownId} styles={styles}
          />
        )}

        {activeTab === 'marks' && (
          <EnterMarks subjects={subjects} user={user} styles={styles} />
        )}

        {activeTab === 'feedback' && (
          <FeedbackCenter subjects={subjects} user={user} styles={styles} />
        )}

        {activeTab === 'reports' && (
          <ReportCenter subjects={subjects} user={user} styles={styles} />
        )}

        {activeTab === 'validate' && (
          <ValidateMarks user={user} styles={styles} />
        )}

        {activeTab === 'analytics' && (
          <LecturerAnalytics subjects={subjects} user={user} styles={styles} />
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
  sidebar: { width: '240px', flexShrink: 0, backgroundColor: '#ffffff', borderRadius: '18px', padding: '14px', border: '1px solid #eef2f7', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 18px 40px -24px rgba(79,70,229,0.3)', display: 'flex', flexDirection: 'column', gap: '5px', position: 'sticky', top: '20px' },
  sidebarLabel: { fontSize: '11px', fontWeight: '700', letterSpacing: '1.2px', textTransform: 'uppercase', color: '#94a3b8', padding: '6px 12px 10px' },
  content: { flex: 1, minWidth: '320px' },
  viewContainer: { backgroundColor: '#ffffff', borderRadius: '18px', padding: '30px', boxShadow: '0 1px 3px rgba(15,23,42,0.04), 0 18px 40px -24px rgba(79,70,229,0.35)', border: '1px solid #eef2f7' },

  successBanner: { background: 'linear-gradient(135deg,#ecfdf5,#d1fae5)', color: '#065f46', padding: '14px 20px', borderRadius: '12px', marginBottom: '20px', borderLeft: '5px solid #10b981', fontSize: '14px' },
  errorBanner: { background: 'linear-gradient(135deg,#fef2f2,#fee2e2)', color: '#991b1b', padding: '14px 20px', borderRadius: '12px', marginBottom: '20px', borderLeft: '5px solid #ef4444', fontSize: '14px' },

  sectionTitle: { color: '#0f172a', marginTop: 0, marginBottom: '20px', fontSize: '23px', fontWeight: '800' },
  subTitle: { color: '#1e293b', fontSize: '17px', margin: '0 0 15px 0', fontWeight: '700' },

  panel: { backgroundColor: '#f8fafc', padding: '22px', borderRadius: '14px', border: '1px solid #eef2f7', marginBottom: '20px' },
  card: { padding: '20px', backgroundColor: '#ffffff', border: '1px solid #eef2f7', borderRadius: '14px', cursor: 'pointer', transition: 'transform .2s ease, box-shadow .2s ease', boxShadow: '0 1px 2px rgba(15,23,42,0.04), 0 12px 26px -18px rgba(79,70,229,0.3)' },

  inputLabel: { display: 'block', fontWeight: '600', color: '#334155', marginBottom: '8px', fontSize: '13.5px' },
  inputField: { width: '100%', padding: '11px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', backgroundColor: '#ffffff', color: '#0f172a' },

  primaryBtn: { padding: '12px 22px', background: 'linear-gradient(135deg,#4f46e5,#6366f1)', color: '#ffffff', border: 'none', borderRadius: '11px', fontWeight: '700', fontSize: '15px', cursor: 'pointer', boxShadow: '0 10px 20px -10px rgba(79,70,229,0.65)' },
  secondaryBtn: { padding: '9px 16px', backgroundColor: '#ffffff', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '11px', fontWeight: '600', fontSize: '14px', cursor: 'pointer' },
  aiBtn: { padding: '9px 16px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', color: '#ffffff', border: 'none', borderRadius: '11px', fontWeight: '700', fontSize: '14px', cursor: 'pointer', boxShadow: '0 10px 20px -10px rgba(124,58,237,0.65)' },

  badgeQuiz: { padding: '4px 11px', backgroundColor: '#e0f2fe', color: '#0369a1', fontSize: '12px', borderRadius: '20px', fontWeight: '700', marginRight: '10px', border: '1px solid #bae6fd' },
  badgeFile: { padding: '4px 11px', backgroundColor: '#eef2ff', color: '#4338ca', fontSize: '12px', borderRadius: '20px', fontWeight: '700', marginRight: '10px', border: '1px solid #c7d2fe' },
};

const navBtnStyle = (isActive, isSpecial = false) => ({
  display: 'block', width: '100%', textAlign: 'left',
  padding: '12px 16px',
  background: isActive
    ? (isSpecial ? 'linear-gradient(135deg,#7c3aed,#a855f7)' : 'linear-gradient(135deg,#4f46e5,#6366f1)')
    : 'transparent',
  color: isActive ? '#ffffff' : '#475569',
  border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: isActive ? '700' : '600', fontSize: '14px',
  boxShadow: isActive ? '0 12px 22px -12px rgba(79,70,229,0.7)' : 'none', transition: 'all 0.2s ease'
});

export default LecturerDashboard;