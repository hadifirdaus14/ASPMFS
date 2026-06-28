import React from 'react';

const SubjectList = ({ subjects, onSubjectClick, styles }) => {
  if (subjects.length === 0) return <p style={{ color: '#64748b', fontStyle: 'italic', textAlign: 'center', padding: '40px' }}>You are not enrolled in any courses yet.</p>;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
      {subjects.map(sub => (
        <div key={sub._id} onClick={() => onSubjectClick(sub)} style={styles.card} 
             onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} 
             onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
          <h4 style={styles.cardTitle}>{sub.courseCode}</h4>
          <p style={styles.cardSubtitle}>{sub.name}</p>
        </div>
      ))}
    </div>
  );
};

export default SubjectList;