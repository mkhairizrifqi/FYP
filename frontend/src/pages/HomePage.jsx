import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProjects, getSupervisors } from '../api/client';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics', 'supervisors', 'titles'
  
  // Projects data
  const [pastTitles, setPastTitles] = useState([]);
  const [loadingTitles, setLoadingTitles] = useState(true);

  // Supervisors data
  const [supervisors, setSupervisors] = useState([]);
  const [loadingSv, setLoadingSv] = useState(true);

  // Filter/Search states
  const [svSearch, setSvSearch] = useState('');
  const [expandedSvId, setExpandedSvId] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('All');
  const [visibleCount, setVisibleCount] = useState(15);

  useEffect(() => {
    // Fetch projects and filter for 'previous' projects (past titles)
    getProjects()
      .then((res) => {
        const previousProjects = res.data.filter((p) => p.status === 'previous');
        setPastTitles(previousProjects);
        setLoadingTitles(false);
      })
      .catch((err) => {
        console.error('Failed to fetch past titles:', err);
        setLoadingTitles(false);
      });

    // Fetch supervisors
    getSupervisors()
      .then((res) => {
        setSupervisors(res.data);
        setLoadingSv(false);
      })
      .catch((err) => {
        console.error('Failed to fetch supervisors:', err);
        setLoadingSv(false);
      });
  }, []);

  const toTitleCase = (str) => {
    if (!str) return '';
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const cleanArea = (str) => {
    if (!str) return '';
    return str.trim().toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Get unique areas from past projects for the category filter dropdown
  const uniqueAreas = ['All', ...new Set(pastTitles.map((p) => cleanArea(p.project_area)).filter(Boolean))];

  // Filter supervisors
  const filteredSv = supervisors.filter(
    (s) =>
      s.name.toLowerCase().includes(svSearch.toLowerCase()) ||
      s.expertise.toLowerCase().includes(svSearch.toLowerCase())
  );

  // Filter titles
  const filteredTitles = pastTitles.filter((p) => {
    const matchSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchArea = selectedArea === 'All' || cleanArea(p.project_area) === selectedArea;
    return matchSearch && matchArea;
  });

  // Calculate project areas distribution for the graph
  const areaCounts = {};
  pastTitles.forEach((p) => {
    if (p.project_area) {
      const area = cleanArea(p.project_area);
      areaCounts[area] = (areaCounts[area] || 0) + 1;
    }
  });

  // Sort and take all domains/expertises for the chart
  const topAreas = Object.entries(areaCounts)
    .map(([area, count]) => ({ area, count }))
    .sort((a, b) => b.count - a.count);

  const maxCount = topAreas.length > 0 ? topAreas[0].count : 1;

  const handleRoleLogin = (role) => {
    navigate(`/login/${role}`);
  };

  return (
    <div className="homepage-container">
      {/* Top Navbar */}
      <nav className="home-nav">
        <Link to="/" className="home-nav-logo">
          <div style={{ width: '32px', height: '32px' }}>
            <img src="/icon.png" alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <h2><span style={{ color: 'var(--accent-gold)' }}>FY</span>Pulse</h2>
        </Link>
        
        <div className="home-nav-links">
          <a href="#portal-section" onClick={() => setActiveTab('analytics')} className={`home-nav-link ${activeTab === 'analytics' ? 'active' : ''}`}>Analytics</a>
          <a href="#portal-section" onClick={() => setActiveTab('supervisors')} className={`home-nav-link ${activeTab === 'supervisors' ? 'active' : ''}`}>Supervisors</a>
          <a href="#portal-section" onClick={() => setActiveTab('titles')} className={`home-nav-link ${activeTab === 'titles' ? 'active' : ''}`}>FYP Past Titles</a>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="home-hero">
        <div className="home-hero-content">
          <div className="hero-logo-container" style={{ width: '100px', height: '100px', marginBottom: '15px' }}>
            <img src="/icon.png" alt="UiTM Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <h1>
            Find Your Perfect <span>FYP Match</span> and Validate Your Project
          </h1>
          <p>
            FYPulse automatically checks project proposal similarities, predicting project domains, and recommends matching supervisors based on current load, availability, and expertise.
          </p>
          <div className="hero-buttons">
            <button className="hero-btn student" onClick={() => handleRoleLogin('student')}>
              Student Login
            </button>
            <button className="hero-btn supervisor" onClick={() => handleRoleLogin('supervisor')}>
              Supervisor Login
            </button>
          </div>
          <div className="hero-register-link">
            New Student? <Link to="/register">Create your account here</Link>
          </div>
        </div>
      </header>

      {/* Homepage Main Content Portal */}
      <section id="portal-section" className="home-section">
        
        {/* Tab Contents */}
        {activeTab === 'analytics' && (
          <div className="domain-chart-container" style={{ padding: '40px 30px', width: '100%', maxWidth: '1100px', margin: '0 auto' }}>
            <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px', color: 'var(--accent-gold)', textAlign: 'center', fontFamily: 'Outfit' }}>
              FYP Domain Analytics
            </h3>
            <p style={{ color: '#cbd5e1', fontSize: '14.5px', textAlign: 'center', marginBottom: '30px', maxWidth: '750px', margin: '0 auto 24px', lineHeight: '1.6' }}>
              Distribution of past project areas and expertises.
            </p>
            {loadingTitles ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                <div className="spinner-glow"></div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {topAreas.map((item, idx) => {
                  const percentage = (item.count / maxCount) * 100;
                  return (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                      <div style={{ width: '280px', fontSize: '15px', fontWeight: '500', color: '#e2e8f0', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.area}
                      </div>
                      <div style={{ flex: 1, height: '30px', background: 'rgba(255, 255, 255, 0.12)', borderRadius: '8px', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                        <div 
                          style={{ 
                            width: `${percentage}%`, 
                            height: '100%', 
                            background: 'linear-gradient(90deg, var(--accent-gold) 0%, #ff9800 100%)', 
                            borderRadius: '7px',
                            transition: 'width 0.8s ease-out'
                          }}
                        ></div>
                      </div>
                      <div style={{ width: '60px', fontSize: '16px', fontWeight: '600', color: '#ffffff' }}>
                        {item.count}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'supervisors' && (
          <div className="domain-chart-container" style={{ padding: '40px 30px', width: '100%', maxWidth: '1100px', margin: '0 auto' }}>
            <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px', color: 'var(--accent-gold)', textAlign: 'center', fontFamily: 'Outfit' }}>
              Supervisors List
            </h3>
            <p style={{ color: '#cbd5e1', fontSize: '14.5px', textAlign: 'center', marginBottom: '30px', maxWidth: '750px', margin: '0 auto 24px', lineHeight: '1.6' }}>
              Search supervisors and check slot quotas.
            </p>

            <div className="table-actions" style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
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
                  value={svSearch}
                  onChange={(e) => setSvSearch(e.target.value)}
                />
              </div>
              <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                {filteredSv.length} supervisors
              </span>
            </div>

            {loadingSv ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                <div className="spinner-glow"></div>
              </div>
            ) : (
              <div className="supervisors-scroll-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                <div className="supervisors-grid" style={{ gridTemplateColumns: '1fr', gap: '20px', paddingRight: '4px' }}>
                  {filteredSv.map((s) => {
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
        )}

        {activeTab === 'titles' && (
          <div className="domain-chart-container" style={{ padding: '40px 30px', width: '100%', maxWidth: '1100px', margin: '0 auto' }}>
            <h3 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px', color: 'var(--accent-gold)', textAlign: 'center', fontFamily: 'Outfit' }}>
              FYP Past Titles
            </h3>
            <p style={{ color: '#cbd5e1', fontSize: '14.5px', textAlign: 'center', marginBottom: '30px', maxWidth: '750px', margin: '0 auto 24px', lineHeight: '1.6' }}>
              Browse past project titles for originality reference.
            </p>

            <div className="table-actions" style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '12px', flexGrow: 1, maxWidth: '700px' }}>
                <div style={{ position: 'relative', flexGrow: 1 }}>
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
                    placeholder="Search project titles..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVisibleCount(15);
                    }}
                  />
                </div>
                
                <select
                  className="filter-select"
                  style={{ padding: '8px 16px', background: 'rgba(255, 255, 255, 0.08)', border: '1px solid rgba(255, 255, 255, 0.2)', color: '#ffffff', borderRadius: '6px', fontSize: '13px' }}
                  value={selectedArea}
                  onChange={(e) => {
                    setSelectedArea(e.target.value);
                    setVisibleCount(15);
                  }}
                >
                  {uniqueAreas.map((area, idx) => (
                    <option key={idx} value={area} style={{ background: 'var(--accent-primary)', color: '#ffffff' }}>{area === 'All' ? 'All Areas' : area}</option>
                  ))}
                </select>
              </div>
              
              <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                {filteredTitles.length} records
              </span>
            </div>

            {loadingTitles ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
                <div className="spinner-glow"></div>
              </div>
            ) : filteredTitles.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
                <p>No past project titles match your search criteria.</p>
              </div>
            ) : (
              <div className="titles-scroll-container" style={{ maxHeight: '480px', overflowY: 'auto' }}>
                <div className="data-table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Project Title</th>
                        <th>Research Area</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTitles.slice(0, visibleCount).map((p) => (
                        <tr key={p.id}>
                          <td className="name-cell" style={{ maxWidth: '550px', lineHeight: 1.4, fontWeight: 500 }}>
                            {toTitleCase(p.title)}
                          </td>
                          <td>
                            <span className="area-tag" style={{ fontSize: '12px' }}>
                              {cleanArea(p.project_area) || 'N/A'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredTitles.length > visibleCount && (
                  <div className="load-more-container" style={{ marginTop: '20px' }}>
                    <button 
                      className="load-more-btn"
                      onClick={() => setVisibleCount((prev) => prev + 15)}
                      style={{ cursor: 'pointer' }}
                    >
                      Load More Titles ({filteredTitles.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <footer className="home-footer">
        <p>&copy; {new Date().getFullYear()} FYPulse. Faculty of Computer & Mathematical Sciences (CS230 - Bachelor of Computer Science (Hons.)), UiTM Jasin, Melaka. All rights reserved.</p>
      </footer>
    </div>
  );
}
