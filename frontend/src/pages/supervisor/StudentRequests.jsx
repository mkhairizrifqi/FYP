import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSupervisorRequests, respondToRequest } from '../../api/client';
import Toast from '../../components/Toast';

export default function StudentRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [rejectingReq, setRejectingReq] = useState(null);
  const [rejectionNotes, setRejectionNotes] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await getSupervisorRequests(user.supervisorId);
      setRequests(res.data);
    } catch {
      setToast('Failed to load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
    const interval = setInterval(fetchRequests, 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.supervisorId]);

  const handleRespond = async (projectId, action, remarks = '') => {
    try {
      await respondToRequest(projectId, user.supervisorId, action, remarks);
      setToast(action === 'accept' ? 'Request accepted!' : 'Request rejected.');
      fetchRequests();
    } catch (err) {
      setToast(err.response?.data?.error || 'Failed to process request.');
    }
  };

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Student Requests</h1>
          <p>Review and approve FYP supervision requests.</p>
        </div>
        <button className="btn-secondary" onClick={fetchRequests} disabled={loading}>
          Reload
        </button>
      </header>

      {loading && requests.length === 0 ? (
        <div className="glass-card loading-panel">
          <div className="spinner-glow"></div>
          <p>Loading requests...</p>
        </div>
      ) : requests.length === 0 ? (
        <div className="glass-card empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '12px', color: 'var(--accent-gold)' }}>
            <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline>
            <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>
          </svg>
          <h3>No Requests</h3>
          <p style={{ color: '#cbd5e1' }}>No new requests at this time.</p>
        </div>
      ) : (
        <div className="requests-list">
          {requests.map((req) => (
            <div key={req.id} className="glass-card request-card">
              <div className="request-header" style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', width: '100%' }}>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-title)' }}>{req.title}</h3>
                    <p style={{ color: '#cbd5e1', fontSize: '14px', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#ffffff' }}>{req.student_name}</strong>
                      <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>({req.student_id})</span>
                      <span style={{ color: '#cbd5e1' }}>({req.student_class})</span>
                      <span style={{ color: '#94a3b8' }}>·</span>
                      <span className="area-tag" style={{ fontSize: '11px' }}>{req.project_area}</span>
                    </p>
                  </div>

                  {/* Score Indicators Row */}
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginLeft: 'auto' }}>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Final Score:</span>
                      <strong style={{ fontSize: '13px', color: 'var(--accent-gold)' }}>
                        {(req.similarity_score * 100).toFixed(1)}%
                      </strong>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Originality Score:</span>
                      <strong style={{ fontSize: '13px', color: 'var(--color-success)' }}>
                        {req.originality_score !== null && req.originality_score !== undefined 
                          ? `${(req.originality_score * 100).toFixed(1)}%` 
                          : 'N/A'}
                      </strong>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Frequency Score:</span>
                      <strong style={{ fontSize: '13px', color: 'var(--color-warning)' }}>
                        {req.frequency_score !== null && req.frequency_score !== undefined 
                          ? `${((1 - req.frequency_score) * 100).toFixed(1)}%` 
                          : 'N/A'}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              <button
                className="btn-link"
                onClick={() => setExpandedId(expandedId === req.id ? null : req.id)}
              >
                {expandedId === req.id ? 'Hide Proposal' : 'View Mini Proposal'}
              </button>

              {expandedId === req.id && (
                <div className="proposal-preview" style={{ marginTop: '10px' }}>
                  {req.proposal_text && req.proposal_text.toLowerCase().endsWith('.pdf') ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(95, 38, 114, 0.3)', padding: '12px 16px', borderRadius: '6px', border: '1px solid rgba(95, 38, 114, 0.5)' }}>
                      <div>
                        <strong style={{ fontSize: '13px', display: 'block', color: 'var(--accent-gold)' }}>Proposal Document (PDF)</strong>
                        <span style={{ fontSize: '11px', color: '#cbd5e1' }}>Open in browser or print to evaluate.</span>
                      </div>
                      <a 
                        href={`http://127.0.0.1:5000${req.proposal_text}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="btn-secondary"
                        style={{ textDecoration: 'none', padding: '6px 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                        </svg>
                        Open PDF
                      </a>
                    </div>
                  ) : (
                    <p style={{ whiteSpace: 'pre-wrap', fontSize: '13px', margin: 0 }}>{req.proposal_text}</p>
                  )}
                </div>
              )}

              <div className="request-actions">
                <button
                  className="btn-select assigned"
                  onClick={() => handleRespond(req.project_id, 'accept')}
                >
                  ✓ Accept
                </button>
                <button
                  className="btn-reject"
                  onClick={() => setRejectingReq(req)}
                >
                  ✕ Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {rejectingReq && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div className="glass-card" style={{
            width: '90%',
            maxWidth: '500px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: '16px' }}>Reject Request</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Please provide notes or remarks explaining why you are rejecting the proposal from <strong>{rejectingReq.student_name}</strong>:
            </p>
            <textarea
              className="input-control"
              style={{
                width: '100%',
                height: '120px',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: 'var(--bg-tertiary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                resize: 'none',
                fontFamily: 'inherit',
                fontSize: '14px',
                marginBottom: '20px'
              }}
              placeholder="E.g., The project scope is too broad for the timeline / Already filled current load..."
              value={rejectionNotes}
              onChange={(e) => setRejectionNotes(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                className="btn-secondary"
                onClick={() => {
                  setRejectingReq(null);
                  setRejectionNotes('');
                }}
              >
                Cancel
              </button>
              <button
                className="btn-reject"
                style={{ padding: '8px 16px' }}
                onClick={() => {
                  handleRespond(rejectingReq.project_id, 'reject', rejectionNotes);
                  setRejectingReq(null);
                  setRejectionNotes('');
                }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
