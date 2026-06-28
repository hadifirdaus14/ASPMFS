import React, { useState } from 'react';

const CourseCatalog = ({ allSubjects, enrolledSubjectIds, handleEnroll, styles }) => {
  const [search, setSearch] = useState('');

  // Filter subjects based on search input
  const filteredSubjects = allSubjects.filter(sub => 
    sub.courseCode.toLowerCase().includes(search.toLowerCase()) || 
    sub.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h4 style={styles.subTitle}>University Course Catalog</h4>
        <input 
          type="text" 
          placeholder="🔍 Search course code or name..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          style={{ ...styles.inputField, width: '300px' }} 
        />
      </div>

      {filteredSubjects.length === 0 ? (
        <p style={{ color: '#64748b', fontStyle: 'italic', textAlign: 'center', padding: '40px' }}>No courses match your search.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {filteredSubjects.map(sub => {
            const isEnrolled = enrolledSubjectIds.includes(sub._id);

            return (
              <div key={sub._id} style={{ ...styles.card, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <h4 style={styles.cardTitle}>{sub.courseCode}</h4>
                  <p style={styles.cardSubtitle}>{sub.name}</p>
                  <p style={{ fontSize: '13px', color: '#64748b', marginTop: '10px' }}>
                    Instructor: {sub.lecturerId?.name || 'TBA'}
                  </p>
                </div>
                
                <div style={{ marginTop: '20px' }}>
                  {isEnrolled ? (
                    <div style={{ width: '100%', padding: '10px', backgroundColor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: '6px', textAlign: 'center', fontWeight: 'bold', fontSize: '14px' }}>
                      ✅ Enrolled
                    </div>
                  ) : (
                    <button 
                      onClick={() => handleEnroll(sub._id)}
                      style={{ width: '100%', padding: '10px', backgroundColor: '#0284c7', color: '#ffffff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', transition: 'background-color 0.2s' }}
                      onMouseOver={(e) => e.target.style.backgroundColor = '#0369a1'}
                      onMouseOut={(e) => e.target.style.backgroundColor = '#0284c7'}
                    >
                      ➕ Enroll Now
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CourseCatalog;