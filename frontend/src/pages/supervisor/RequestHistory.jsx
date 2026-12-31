import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSupervisorHistory } from '../../api/client';
import Toast from '../../components/Toast';

export default function RequestHistory() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [toast, setToast] = useState(null);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await getSupervisorHistory(user.supervisorId);
      setHistory(res.data);
    } catch {
      setToast('Failed to load request history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
    const interval = setInterval(fetchHistory, 15000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.supervisorId]);

  const filtered = history.filter((item) => {
    const matchSearch =
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.student_name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'All' || item.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Request History</h1>
          <p>Review all supervision requests you have previously accepted or rejected.</p>
        </div>
        <button className="btn-secondary" onClick={fetchHistory} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </header>

      <div className="glass-card">
        <div className="table-actions">
          <div style={{ display: 'flex', gap: '12px', flexGrow: 1 }}>
            <input
              type="text"
              className="input-control search-input"
              placeholder="Search by student or title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Decisions</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
            {filtered.length} records found
          </span>
        </div>

        {loading && history.length === 0 ? (
          <div className="loading-panel" style={{ padding: '40px', textAlign: 'center' }}>
            <div className="spinner-glow"></div>
            <p style={{ marginTop: '10px' }}>Loading history...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px', textAlign: 'center' }}>
            <h3>No Records Found</h3>
            <p style={{ color: 'var(--text-secondary)' }}>No processed requests match your criteria.</p>
          </div>
        ) : (
          <div className="data-table-container">
            <table className="data-table" style={{ tableLayout: 'fixed', width: '100%', fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th style={{ width: '150px', padding: '10px 8px' }}>Student / Class</th>
                  <th style={{ padding: '10px 8px' }}>Project Title & Area</th>
                  <th style={{ width: '80px', padding: '10px 8px' }}>Final Score</th>
                  <th style={{ width: '85px', padding: '10px 8px' }}>Originality Score</th>
                  <th style={{ width: '85px', padding: '10px 8px' }}>Frequency Score</th>
                  <th style={{ width: '105px', padding: '10px 8px' }}>Decision Status</th>
                  <th style={{ width: '150px', padding: '10px 8px' }}>Remarks / Reasons</th>
                  <th style={{ width: '80px', padding: '10px 8px' }}>Proposal</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="name-cell" style={{ padding: '10px 8px' }}>
                      <div style={{ lineHeight: 1.3 }}>
                        <div style={{ fontWeight: 600 }} title={item.student_name}>
                          {item.student_name}
                        </div>
                        <div style={{ fontSize: '11px', color: '#cbd5e1', marginTop: '2px' }}>
                          {item.student_class}
                        </div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                          {item.student_id || 'N/A'}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ fontWeight: 500, lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }} title={item.title}>
                          {item.title}
                        </div>
                        <div>
                          <span className="area-tag" style={{ fontSize: '10px', padding: '2px 6px', display: 'inline-block', lineHeight: 1.2 }}>
                            {item.project_area}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 8px', fontWeight: 600 }}>
                      {(item.similarity_score * 100).toFixed(1)}%
                    </td>
                    <td style={{ padding: '10px 8px', color: 'var(--color-success, #10b981)', fontWeight: 500 }}>
                      {item.originality_score !== null && item.originality_score !== undefined
                        ? `${(item.originality_score * 100).toFixed(1)}%`
                        : 'N/A'}
                    </td>
                    <td style={{ padding: '10px 8px', color: 'var(--color-warning, #eab308)', fontWeight: 500 }}>
                      {item.frequency_score !== null && item.frequency_score !== undefined
                        ? `${((1 - item.frequency_score) * 100).toFixed(1)}%`
                        : 'N/A'}
                    </td>
                    <td style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>
                      {item.status === 'accepted' ? (
                        <div>
                          <span className="status-badge accepted">
                            Accepted
                          </span>
                          <div style={{ 
                            fontSize: '10px', 
                            fontWeight: '700', 
                            color: item.student_confirmed === 1 ? '#34d399' : '#fbbf24', 
                            marginTop: '4px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                          }}>
                            {item.student_confirmed === 1 ? 'Confirmed' : 'Pending'}
                          </div>
                        </div>
                      ) : (
                        <span className="status-badge rejected">
                          Rejected
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '10px 8px', fontSize: '12px', lineHeight: 1.3, color: '#cbd5e1' }}>
                      <div style={{ wordBreak: 'break-word', whiteSpace: 'normal' }} title={item.remarks}>
                        {item.remarks ? (
                          item.remarks.startsWith("Supervisor:") ? (
                            <span>
                              <strong style={{ color: '#f87171', marginRight: '4px' }}>[SV]</strong>
                              {item.remarks.replace(/^Supervisor:\s*/, "")}
                            </span>
                          ) : item.remarks.startsWith("Student:") ? (
                            <span>
                              <strong style={{ color: '#38bdf8', marginRight: '4px' }}>[Student]</strong>
                              {item.remarks.replace(/^Student:\s*/, "")}
                            </span>
                          ) : (
                            item.remarks
                          )
                        ) : '-'}
                      </div>
                    </td>
                    <td style={{ padding: '10px 8px' }}>
                      {item.proposal_text ? (
                        <a
                          href={`http://127.0.0.1:5000${item.proposal_text}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary"
                          style={{
                            textDecoration: 'none',
                            padding: '4px 8px',
                            fontSize: '10.5px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Open PDF
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>No PDF</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
