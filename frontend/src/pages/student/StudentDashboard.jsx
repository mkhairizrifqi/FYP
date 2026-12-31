import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getStudentStatus, getProjects } from '../../api/client';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [statusList, setStatusList] = useState([]);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    getStudentStatus(user.name)
      .then((res) => {
        setStatusList(Array.isArray(res.data) ? res.data : [res.data]);
      })
      .catch(() => {});
    getProjects()
      .then((res) => {
        const previousProjects = res.data.filter((p) => p.status === 'previous');
        setProjects(previousProjects);
      })
      .catch(() => {});
  }, [user.name]);

  const hasTitle = statusList.length > 0;
  const hasSupervisor = statusList.some((p) => p.supervisor_name);
  const hasProposal = statusList.some((p) => p.proposal_text);
  const isApproved = statusList.some((p) => p.status === 'accepted');

  const draftCount = statusList.filter((s) => s.status === 'draft').length;
  const pendingCount = statusList.filter((s) => s.status === 'pending').length;
  const acceptedCount = statusList.filter((s) => s.status === 'accepted' || (s.status === 'accepted' && s.student_confirmed === 1)).length;
  const rejectedCount = statusList.filter((s) => s.status === 'rejected').length;

  const steps = [
    { num: 1, label: 'Validate Title', done: hasTitle },
    { num: 2, label: 'Select Supervisor', done: hasSupervisor },
    { num: 3, label: 'Submit Proposal', done: hasProposal },
    { num: 4, label: 'Approval', done: isApproved },
  ];

  const cleanArea = (str) => {
    if (!str) return 'Unassigned';
    return str.trim().toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Group projects by area for the chart
  const areaCounts = {};
  projects.forEach((p) => {
    const area = cleanArea(p.project_area);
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
          <p>Student dashboard — track your FYP proposal flow.</p>
        </div>
        <div className="header-meta">Academic Year: 2026/2027</div>
      </header>

      <div className="stats-cards-grid">
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper" style={{ background: 'rgba(2, 132, 199, 0.15)', color: '#38bdf8' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"></path>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{draftCount}</span>
            <span className="stat-label">Draft Proposals</span>
          </div>
        </div>
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper green" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{acceptedCount}</span>
            <span className="stat-label">Accepted Proposals</span>
          </div>
        </div>
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper cyan" style={{ background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{pendingCount}</span>
            <span className="stat-label">Pending Proposals</span>
          </div>
        </div>
        <div className="stat-glass-card">
          <div className="stat-icon-wrapper" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </div>
          <div className="stat-content">
            <span className="stat-num">{rejectedCount}</span>
            <span className="stat-label">Rejected Proposals</span>
          </div>
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: '24px' }}>
        <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: '24px' }}>FYP Workflow</h3>
        <div className="workflow-steps">
          {steps.map((step, i) => (
            <div key={step.num} className={`workflow-step ${step.done ? 'done' : ''}`}>
              <div className="step-circle">{step.done ? '✓' : step.num}</div>
              <span className="step-label">{step.label}</span>
              {i < steps.length - 1 && <div className="step-connector" />}
            </div>
          ))}
        </div>
      </div>

      <div className="glass-card" style={{ marginTop: '24px' }}>
        <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-gold)' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent-gold)' }}>
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          FYP Projects by Research Area
        </h3>
        {chartData.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading distribution data...</p>
        ) : (
          <div className="custom-chart-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {chartData.map((data, idx) => {
              const pct = (data.value / maxVal) * 100;
              return (
                <div key={idx} className="chart-row" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div className="chart-row-labels" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 500 }}>
                    <span style={{ color: '#ffffff' }}>{data.name}</span>
                    <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{data.value} projects</span>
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
