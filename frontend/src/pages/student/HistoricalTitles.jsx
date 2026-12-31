import React, { useState, useEffect } from 'react';
import { getProjects } from '../../api/client';
import Toast from '../../components/Toast';

export default function HistoricalTitles() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getProjects()
      .then((res) => setProjects(res.data.filter((p) => p.status === 'previous')))
      .catch(() => setToast('Failed to load historical titles.'));
  }, []);

  const toTitleCase = (str) => {
    if (!str) return '';
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const cleanArea = (str) => {
    if (!str) return '';
    return str.trim().toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const areas = ['All', ...new Set(projects.map((p) => cleanArea(p.project_area)).filter(Boolean))];

  const filtered = projects.filter((p) => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase());
    const matchArea = areaFilter === 'All' || cleanArea(p.project_area) === areaFilter;
    return matchSearch && matchArea;
  });

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>FYP Past Titles</h1>
          <p>Archive of past projects for title originality reference.</p>
        </div>
      </header>

      <div className="glass-card">
        <div className="table-actions">
          <div style={{ display: 'flex', gap: '12px', flexGrow: 1 }}>
            <input
              type="text"
              className="input-control search-input"
              placeholder="Search project titles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="filter-select"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
            >
              {areas.map((a) => (
                <option key={a} value={a}>{a === 'All' ? 'All Areas' : a}</option>
              ))}
            </select>
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            {filtered.length} records
          </span>
        </div>

        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Project Title</th>
                <th>Research Area</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="name-cell" style={{ maxWidth: '500px', lineHeight: 1.4, fontWeight: 500 }}>
                    {toTitleCase(p.title)}
                  </td>
                  <td><span className="area-tag" style={{ fontSize: '12px' }}>{cleanArea(p.project_area) || 'N/A'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
