import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSupervisorRequests, getAssignedStudents, getSupervisors } from '../../api/client';

export default function SupervisorDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [assigned, setAssigned] = useState([]);
  const [capacity, setCapacity] = useState({ current: 0, total: 5 });

  useEffect(() => {
    if (!user.supervisorId) return;
    getSupervisorRequests(user.supervisorId).then((res) => setRequests(res.data)).catch(() => {});
    getAssignedStudents(user.supervisorId).then((res) => setAssigned(res.data)).catch(() => {});
    getSupervisors().then((res) => {
      const sv = res.data.find((s) => s.id === user.supervisorId);
      if (sv) setCapacity({ current: sv.current_load, total: sv.capacity });
    }).catch(() => {});
  }, [user.supervisorId]);

  const cleanArea = (str) => {
    if (!str) return 'Unassigned';
    return str.trim().toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Group assigned students by project area
  const areaCounts = {};
  assigned.forEach((std) => {
    const area = cleanArea(std.project_area);
    areaCounts[area] = (areaCounts[area] || 0) + 1;
  });

  const chartData = Object.entries(areaCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const maxVal = Math.max(...chartData.map((d) => d.value), 1);

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Welcome, {user.name}</h1>
          <p>Supervisor dashboard — manage your requests and students.</p>
        </div>
        <div className="header-meta">Academic Year: 2026/2027</div>
      </header>

      <div className="stats-cards-grid">
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper purple" style={{ background: 'rgba(192, 132, 252, 0.15)', color: '#c084fc' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{requests.length}</span>
            <span className="stat-label">Pending Requests</span>
          </div>
        </div>
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper cyan" style={{ background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
              <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"></path>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{assigned.length}</span>
            <span className="stat-label">Assigned Students</span>
          </div>
        </div>
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper green" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10"></line>
              <line x1="12" y1="20" x2="12" y2="4"></line>
              <line x1="6" y1="20" x2="6" y2="14"></line>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{capacity.current}/{capacity.total}</span>
            <span className="stat-label">Quota Used</span>
          </div>
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: '24px' }}>
        <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-gold)' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent-gold)' }}>
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          Assigned Students by Expertise Area
        </h3>
        {chartData.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No assigned students yet.</p>
        ) : (
          <div className="custom-chart-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {chartData.map((data, idx) => {
              const pct = (data.value / maxVal) * 100;
              return (
                <div key={idx} className="chart-row" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div className="chart-row-labels" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 500 }}>
                    <span style={{ color: '#ffffff' }}>{data.name}</span>
                    <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{data.value} {data.value === 1 ? 'student' : 'students'}</span>
                  </div>
                  <div className="chart-bar-bg" style={{ height: '10px', background: 'rgba(255, 255, 255, 0.12)', borderRadius: '5px', overflow: 'hidden' }}>
                    <div 
                      className="chart-bar-fill" 
                      style={{ 
                        width: `${pct}%`, 
                        height: '100%', 
                        background: 'linear-gradient(90deg, var(--accent-gold) 0%, #ff9800 100%)',
                        borderRadius: '5px',
                        transition: 'width 1s ease-in-out'
                      }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
