import React from 'react';

const ManageSubjects = ({
  handleCreateSubject, courseCode, setCourseCode, subjectName, setSubjectName,
  subjectLecturerSearch, setSubjectLecturerSearch, selectedLecturer, setSelectedLecturer, formLecturers, styles
}) => {
  return (
    <div>
      <h3 style={styles.sectionTitle}>Course Initialization</h3>
      <p style={{ color: '#64748b', marginBottom: '25px', fontSize: '14px' }}>
        Create a new subject and assign an instructor. Students will enroll themselves via the Course Catalog.
      </p>

      <form onSubmit={handleCreateSubject}>
        
        {/* Step 1: Course Details */}
        <div style={{ backgroundColor: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 15px 0', color: '#001f3f' }}>1. Course Information</h4>
          <div style={{ display: 'flex', gap: '20px' }}>
            <div style={{ flex: 1 }}>
              <label style={styles.inputLabel}>Course Code</label>
              <input type="text" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} required placeholder="e.g., CS101" style={styles.inputField} />
            </div>
            <div style={{ flex: 2 }}>
              <label style={styles.inputLabel}>Subject Name</label>
              <input type="text" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} required placeholder="e.g., Intro to Computer Science" style={styles.inputField} />
            </div>
          </div>
        </div>

        {/* Step 2: Assign Lecturer (Upgraded UI) */}
        <div style={{ backgroundColor: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '25px' }}>
          <h4 style={{ margin: '0 0 15px 0', color: '#001f3f' }}>2. Assign Instructor</h4>
          
          <input 
            type="text" 
            placeholder="🔍 Search faculty by name or email..." 
            value={subjectLecturerSearch} 
            onChange={(e) => setSubjectLecturerSearch(e.target.value)} 
            style={{ ...styles.inputField, marginBottom: '15px' }} 
          />
          
          {/* Scrollable, instantly filtering list instead of a hidden select dropdown */}
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #cbd5e1', padding: '10px', borderRadius: '6px', backgroundColor: '#ffffff' }}>
            {formLecturers.length === 0 ? (
              <p style={{ margin: '10px', color: '#ef4444', fontSize: '13px' }}>No faculty match your search.</p>
            ) : (
              formLecturers.map(lec => (
                <label 
                  key={lec._id} 
                  style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', marginBottom: '5px', backgroundColor: selectedLecturer === lec._id ? '#f0f9ff' : 'transparent', border: selectedLecturer === lec._id ? '1px solid #bae6fd' : '1px solid transparent', borderRadius: '6px', cursor: 'pointer', transition: 'background-color 0.2s' }}
                >
                  <input 
                    type="radio" 
                    name="lecturerSelect" 
                    checked={selectedLecturer === lec._id} 
                    onChange={() => setSelectedLecturer(lec._id)} 
                    style={{ marginRight: '12px', transform: 'scale(1.2)', accentColor: '#0284c7' }} 
                    required
                  />
                  <span style={{ fontSize: '14px', color: '#334155' }}>
                    <strong>{lec.name}</strong> <span style={{ color: '#64748b' }}>({lec.email})</span>
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        <button type="submit" style={styles.submitBtn}>
          Initialize Course
        </button>
      </form>
    </div>
  );
};

export default ManageSubjects;