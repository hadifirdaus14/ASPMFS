import React, { useState } from 'react';

const WorkspaceHome = ({ subjects, expandedSubject, handleSubjectClick, subjectTasks, onEditTask, onDeleteTask, styles }) => {
  // Track which task's 3-dots menu is currently open
  const [openMenuId, setOpenMenuId] = useState(null);

  const toggleMenu = (e, taskId) => {
    e.stopPropagation(); // Prevents the accordion from closing when clicking the dots
    setOpenMenuId(openMenuId === taskId ? null : taskId);
  };

  return (
    <div>
      <h3 style={styles.sectionTitle}>Assigned Classes</h3>
      <p style={{ color: '#64748b', marginBottom: '25px', fontSize: '14px' }}>Select a course to view currently active assessments and quizzes.</p>
      
      {subjects.length === 0 ? <p style={{ color: '#94a3b8', fontStyle: 'italic' }}>You have no subjects assigned yet.</p> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {subjects.map(sub => (
            
            // 🔥 FIX 1: Removed `overflow: 'hidden'` from this outer wrapper
            <div key={sub._id} style={{ border: expandedSubject === sub._id ? '2px solid #001f3f' : '1px solid #e2e8f0', borderRadius: '10px', transition: 'all 0.2s ease' }}>
              
              {/* 🔥 FIX 2: Manually added borderTop/Bottom radius to the header */}
              <div 
                onClick={() => handleSubjectClick(sub._id)} 
                style={{ 
                  backgroundColor: expandedSubject === sub._id ? '#f8fafc' : '#ffffff', 
                  padding: '18px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  borderTopLeftRadius: '8px', borderTopRightRadius: '8px',
                  borderBottomLeftRadius: expandedSubject === sub._id ? '0' : '8px',
                  borderBottomRightRadius: expandedSubject === sub._id ? '0' : '8px'
                }}
              >
                <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#001f3f' }}>{sub.courseCode} - {sub.name}</span>
                <span style={{ color: '#64748b', transform: expandedSubject === sub._id ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>▶</span>
              </div>
              
              {expandedSubject === sub._id && (
                
                // 🔥 FIX 3: Manually added bottom border radius to the expanded content area
                <div style={{ padding: '20px', backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0', borderBottomLeftRadius: '8px', borderBottomRightRadius: '8px' }}>
                  <h4 style={{ marginTop: 0, color: '#334155', fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px' }}>Assigned Tasks</h4>
                  {subjectTasks.length === 0 ? <p style={{ color: '#94a3b8', fontStyle: 'italic', margin: 0 }}>No assessments assigned yet.</p> : (
                    <ul style={{ margin: 0, paddingLeft: '0', listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {subjectTasks.map(task => (
                        <li key={task._id} style={{ display: 'flex', alignItems: 'center', padding: '10px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                          <span style={task.assessmentType === 'Quiz' ? styles.badgeQuiz : styles.badgeFile}>{task.assessmentType}</span>
                          <span style={{ color: '#334155' }}><strong>{task.title}</strong></span>
                          <span style={{ marginLeft: 'auto', fontSize: '13px', color: '#64748b' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                          
                          {/* --- 3 DOTS MENU --- */}
                          <div style={{ marginLeft: '15px', position: 'relative' }}>
                            <button 
                              onClick={(e) => toggleMenu(e, task._id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: '#64748b', padding: '0 5px' }}
                            >
                              &#8942;
                            </button>

                            {openMenuId === task._id && (
                              // 🔥 FIX 4: Increased zIndex to 50 so it floats above the next card
                              <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: '5px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 50, width: '120px', overflow: 'hidden' }}>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onEditTask(task); }}
                                  style={{ display: 'block', width: '100%', padding: '10px 15px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: '#334155', borderBottom: '1px solid #e2e8f0' }}
                                  onMouseOver={(e) => e.target.style.backgroundColor = '#f8fafc'} onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
                                >
                                  ✏️ Edit Task
                                </button>
                                <button 
                                  onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onDeleteTask(task._id); }}
                                  style={{ display: 'block', width: '100%', padding: '10px 15px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px', color: '#dc2626' }}
                                  onMouseOver={(e) => e.target.style.backgroundColor = '#fef2f2'} onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
                                >
                                  🗑️ Delete
                                </button>
                              </div>
                            )}
                          </div>

                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WorkspaceHome;