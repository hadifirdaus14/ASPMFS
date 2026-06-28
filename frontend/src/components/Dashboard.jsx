import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Import our new role-specific views
import AdminDashboard from './AdminDashboard';
import LecturerDashboard from './LecturerDashboard';
import StudentDashboard from './StudentDashboard';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
      setUser(JSON.parse(userInfo));
    } else {
      navigate('/');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('userInfo');
    navigate('/');
  };

  if (!user) return <p style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Loading...</p>;

  const initials = user.name
    ? user.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  const roleAccent = {
    Admin: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    Lecturer: 'linear-gradient(135deg, #4f46e5, #6366f1)',
    Student: 'linear-gradient(135deg, #0ea5e9, #38bdf8)'
  }[user.role] || 'linear-gradient(135deg, #4f46e5, #6366f1)';

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '28px 24px 70px' }}>
      {/* UNIVERSAL HEADER (Everyone sees this) */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px',
        background: roleAccent, borderRadius: '20px', padding: '24px 28px', marginBottom: '28px',
        boxShadow: '0 18px 40px -20px rgba(79, 70, 229, 0.55)', color: '#fff'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div style={{
            width: '60px', height: '60px', borderRadius: '18px', flexShrink: 0,
            background: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '24px', fontWeight: '800', color: '#fff', border: '1px solid rgba(255,255,255,0.35)'
          }}>
            {initials}
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', letterSpacing: '1.5px', textTransform: 'uppercase', opacity: 0.85 }}>
              🎓 ASPMFS Portal
            </div>
            <h1 style={{ margin: '4px 0 6px', fontSize: '26px', fontWeight: '800', color: '#fff' }}>
              Welcome back, {user.name}!
            </h1>
            <span style={{
              fontSize: '12px', fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.22)',
              padding: '4px 12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.3)'
            }}>
              {user.role}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          style={{
            padding: '11px 22px', backgroundColor: 'rgba(255,255,255,0.16)', color: '#fff',
            border: '1px solid rgba(255,255,255,0.4)', borderRadius: '12px', cursor: 'pointer',
            fontWeight: '700', fontSize: '14px'
          }}
        >
          Log Out →
        </button>
      </div>

      {/* TRAFFIC CONTROLLER: Render the correct UI based on role */}
      <div className="fade-in">
        {user.role === 'Admin' && <AdminDashboard user={user} />}
        {user.role === 'Lecturer' && <LecturerDashboard user={user} />}
        {user.role === 'Student' && <StudentDashboard user={user} />}
      </div>
    </div>
  );
};

export default Dashboard;