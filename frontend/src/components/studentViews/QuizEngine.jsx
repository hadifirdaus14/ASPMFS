import React from 'react';

const QuizEngine = ({ selectedTask, timeLeft, formatTime, quizData, quizAnswers, handleQuizOptionSelect, handleQuizSubmit, styles }) => {
  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      
      {/* Sticky Exam Header */}
      <div style={{ position: 'sticky', top: '10px', backgroundColor: '#001f3f', color: '#ffffff', padding: '20px 25px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 100, marginBottom: '30px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' }}>
        <div>
          <span style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Active Examination</span>
          <h3 style={{ margin: '5px 0 0 0', fontSize: '20px' }}>{selectedTask.title}</h3>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Time Remaining</span>
          <h2 style={{ margin: '0', fontFamily: '"Courier New", monospace', fontSize: '28px', color: timeLeft < 60 ? '#fca5a5' : '#ffffff' }}>
            {formatTime(timeLeft)}
          </h2>
        </div>
      </div>

      {/* Question Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
        {quizData.map((q, visibleIndex) => (
          <div key={q.originalQuestionIndex} style={styles.panel}>
            <h4 style={{ margin: '0 0 20px 0', color: '#0f172a', fontSize: '18px', lineHeight: '1.5' }}>
              <span style={{ color: '#64748b', marginRight: '10px' }}>{visibleIndex + 1}.</span> 
              {q.questionText}
            </h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {q.shuffledOptions.map((opt, optIndex) => {
                const isSelected = quizAnswers[q.originalQuestionIndex] === opt.originalIndex;
                return (
                  <label key={optIndex} style={{ display: 'flex', alignItems: 'center', padding: '16px', border: isSelected ? '2px solid #0284c7' : '1px solid #e2e8f0', borderRadius: '8px', cursor: 'pointer', backgroundColor: isSelected ? '#f0f9ff' : '#ffffff', transition: 'all 0.2s ease' }}>
                    <input type="radio" name={`question-${q.originalQuestionIndex}`} onChange={() => handleQuizOptionSelect(q.originalQuestionIndex, opt.originalIndex)} checked={isSelected} style={{ marginRight: '15px', transform: 'scale(1.3)', accentColor: '#0284c7' }} />
                    <span style={{ fontSize: '16px', color: isSelected ? '#0369a1' : '#334155', fontWeight: isSelected ? '600' : '400' }}>{opt.text}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Submission Footer */}
      <div style={{ marginTop: '40px', padding: '30px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
        <p style={{ color: '#475569', marginBottom: '20px' }}>Please review your answers before submitting. This action cannot be undone.</p>
        <button onClick={() => { if(window.confirm('Are you sure you want to submit your examination?')) handleQuizSubmit(false); }} style={{ ...styles.primaryBtn, backgroundColor: '#16a34a', padding: '16px 40px', fontSize: '18px', boxShadow: '0 4px 6px rgba(22, 163, 74, 0.2)' }}>
          Submit Examination
        </button>
      </div>
    </div>
  );
};

export default QuizEngine;