import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { checkStatus } from '../api/client';

export default function Layout({ role, navItems }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dbStatus, setDbStatus] = useState('offline');

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await checkStatus();
        setDbStatus((res.data.status === 'online' || res.data.status === 'ok') ? 'online' : 'offline');
      } catch {
        setDbStatus('offline');
      }
    };
    poll();
    const interval = setInterval(poll, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    navigate('/', { replace: true });
    setTimeout(() => {
      logout();
    }, 50);
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand-section">
          <div className="brand-icon">
            <img src="/icon.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <h2 className="brand-name">
            <span style={{ color: 'var(--accent-gold)' }}>FY</span>Pulse
          </h2>
        </div>

        <div className="user-badge" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span className="user-role">{role === 'student' ? 'Student' : 'Supervisor'}</span>
          <span className="user-name" style={{ fontWeight: 600, whiteSpace: 'normal', wordBreak: 'break-word', color: '#ffffff' }}>{user?.name}</span>
          {role === 'student' && user?.studentId && (
            <span style={{ fontSize: '12px', color: '#cbd5e1' }}>
              Matric: {user.studentId} | Class: {user.class}
            </span>
          )}
        </div>

        <nav className="nav-links">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              end={item.end}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button className="nav-item logout-btn" onClick={handleLogout}>
          Log Out
        </button>

        <div className="system-status">
          <div className="status-indicator">
            <span className={`status-dot ${dbStatus === 'online' ? 'online' : ''}`}></span>
            System Status: {dbStatus === 'online' ? 'Active' : 'Offline'}
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
