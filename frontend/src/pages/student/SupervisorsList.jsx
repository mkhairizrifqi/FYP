import React, { useState, useEffect } from 'react';
import { getSupervisors } from '../../api/client';
import Toast from '../../components/Toast';

export default function SupervisorsList() {
  const [supervisors, setSupervisors] = useState([]);
  const [loadingSv, setLoadingSv] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedSvId, setExpandedSvId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getSupervisors()
      .then((res) => {
        setSupervisors(res.data);
        setLoadingSv(false);
      })
      .catch(() => {
        setToast('Failed to load supervisors list.');
        setLoadingSv(false);
      });
  }, []);

  const toTitleCase = (str) => {
    if (!str) return '';
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const filtered = supervisors.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.expertise.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Supervisors List</h1>
          <p>Search supervisors and check slot quotas.</p>
        </div>
      </header>

      <div className="glass-card" style={{ padding: '30px' }}>
        <div className="table-actions" style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ position: 'relative', flexGrow: 1, maxWidth: '500px' }}>
            <svg 
              width="16" 
              height="16" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="#64748b" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              className="input-control search-input"
              style={{ paddingLeft: '38px', width: '100%' }}
              placeholder="Search by name or expertise..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            {filtered.length} supervisors
          </span>
        </div>

        {loadingSv ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
            <div className="spinner-glow"></div>
          </div>
        ) : (
          <div className="supervisors-scroll-container" style={{ maxHeight: '550px', overflowY: 'auto' }}>
            <div className="supervisors-grid" style={{ gridTemplateColumns: '1fr', gap: '20px', paddingRight: '4px' }}>
              {filtered.map((s) => {
                const isExpanded = expandedSvId === s.id;
                return (
                  <div
                    key={s.id}
                    className="supervisor-card"
                    style={{
                      padding: '24px',
                      background: 'linear-gradient(135deg, rgba(35, 27, 80, 0.95) 0%, rgba(65, 30, 100, 0.95) 100%)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '12px',
                      color: '#ffffff',
                      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)'
                    }}
                  >
                    <div className="supervisor-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                      <span className="supervisor-name" style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff', fontFamily: 'Outfit, sans-serif' }}>
                        {s.name}
                      </span>
                      <span
                        className="match-score-badge"
                        style={{
                          background: 'rgba(248, 184, 19, 0.12)',
                          color: 'var(--accent-gold)',
                          border: '1px solid rgba(248, 184, 19, 0.4)',
                          padding: '4px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: '700'
                        }}
                      >
                        {s.capacity - s.current_load} {s.capacity - s.current_load === 1 ? 'slot' : 'slots'}
                      </span>
                    </div>

                    <div style={{ fontSize: '14px', marginBottom: '16px', lineHeight: '1.5' }}>
                      <strong style={{ color: 'var(--accent-gold)', fontWeight: '700' }}>Expertise:</strong>{' '}
                      <span style={{ color: '#ffffff', fontWeight: '500' }}>{s.expertise}</span>
                    </div>

                    <div className="capacity-tracker" style={{ marginTop: '14px' }}>
                      <div className="capacity-labels" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span style={{ fontSize: '14px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ color: 'var(--accent-gold)', fontWeight: '700' }}>Quota:</strong>{' '}
                          <strong style={{ color: '#ffffff', fontWeight: '800', fontSize: '14px', background: 'rgba(255, 255, 255, 0.2)', padding: '2px 10px', borderRadius: '6px' }}>{s.current_load}/{s.capacity}</strong>
                        </span>
                      </div>
                      <div className="capacity-bar-bg" style={{ height: '8px', borderRadius: '4px', backgroundColor: 'rgba(255, 255, 255, 0.15)' }}>
                        <div
                          className="capacity-bar-fill"
                          style={{
                            width: `${Math.min((s.current_load / s.capacity) * 100, 100)}%`,
                            height: '100%',
                            borderRadius: '4px',
                            background: s.current_load >= s.capacity ? '#ef4444' : 'linear-gradient(90deg, #ff9800 0%, var(--accent-gold) 100%)',
                            transition: 'width 0.4s ease'
                          }}
                        />
                      </div>
                    </div>
                    
                    <button
                      className="btn-secondary"
                      style={{
                        width: '100%',
                        marginTop: '20px',
                        padding: '12px',
                        fontSize: '13.5px',
                        fontWeight: '700',
                        color: 'var(--accent-gold)',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(248, 184, 19, 0.5)',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                      onClick={() => setExpandedSvId(isExpanded ? null : s.id)}
                    >
                      {isExpanded ? 'Hide Handled Titles' : 'View Handled Titles'}
                    </button>

                    {isExpanded && (
                      <div className="handled-titles-panel" style={{ marginTop: '18px', paddingTop: '18px', borderTop: '1px solid rgba(255, 255, 255, 0.15)' }}>
                        <h5 style={{ marginBottom: '12px', fontSize: '13.5px', color: 'var(--accent-gold)', fontWeight: '700' }}>
                          Handled Projects ({s.handled_projects?.length || 0})
                        </h5>
                        {!s.handled_projects || s.handled_projects.length === 0 ? (
                          <p style={{ fontSize: '13px', color: '#cbd5e1' }}>No handled projects yet.</p>
                        ) : (
                          <ul style={{ paddingLeft: '18px', fontSize: '13px', color: '#e2e8f0', display: 'flex', flexDirection: 'column', gap: '8px', margin: 0 }}>
                            {s.handled_projects.map((proj, idx) => (
                              <li key={idx} style={{ lineHeight: 1.4 }}>
                                <strong>{toTitleCase(proj.title)}</strong>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
