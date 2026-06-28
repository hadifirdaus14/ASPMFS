import React from 'react';

const TaskList = ({ tasks, mySubmissions, onTaskClick, styles }) => {
  if (tasks.length === 0) return <p style={{ color: '#64748b', fontStyle: 'italic', textAlign: 'center', padding: '40px' }}>No pending assessments for this course.</p>;

  return (
    <div style={{ display: 'grid', gap: '15px' }}>
      {tasks.map(task => {
        const isQuiz = task.assessmentType === 'Quiz';
        const isManual = task.assessmentType === 'Manual';
        const submission = mySubmissions.find(sub => (sub.assessment?._id || sub.assessment) === task._id);
        const isSubmitted = !!submission;
        const isGraded = submission && submission.score !== null && submission.score !== undefined;

        // Dynamic border based on status/type
        let borderLeftColor;
        if (isManual) borderLeftColor = isGraded ? '#16a34a' : '#d97706';
        else borderLeftColor = isSubmitted ? '#16a34a' : (isQuiz ? '#0284c7' : '#001f3f');

        return (
          <div
            key={task._id}
            onClick={() => onTaskClick(task)}
            style={{ ...styles.card, borderLeft: `6px solid ${borderLeftColor}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div>
              <h4 style={{ margin: '0 0 10px 0', color: '#001f3f', fontSize: '16px' }}>
                <span style={isQuiz ? styles.badgeQuiz : styles.badgeFile}>{isManual ? 'Physical' : task.assessmentType}</span>
                {task.title}
              </h4>
              <p style={styles.cardSubtitle}>Due Date: {new Date(task.dueDate).toLocaleDateString()}</p>
            </div>
            <div>
              {isManual ? (
                isGraded ? (
                  <span style={{ color: '#16a34a', fontWeight: 'bold', backgroundColor: '#f0fdf4', padding: '6px 12px', borderRadius: '20px' }}>🎯 {submission.score} / {submission.maxScore || 100}</span>
                ) : (
                  <span style={{ color: '#b45309', fontWeight: 'bold', backgroundColor: '#fffbeb', padding: '6px 12px', borderRadius: '20px' }}>⏳ Awaiting Mark</span>
                )
              ) : isSubmitted ? (
                <span style={{ color: '#16a34a', fontWeight: 'bold', backgroundColor: '#f0fdf4', padding: '6px 12px', borderRadius: '20px' }}>✅ Submitted</span>
              ) : (
                <span style={{ color: '#001f3f', fontWeight: 'bold', fontSize: '14px' }}>View Details &rarr;</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default TaskList;