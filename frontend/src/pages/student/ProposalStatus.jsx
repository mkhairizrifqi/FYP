import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getStudentStatus, rejectMatch, acceptMatch, submitProposal } from '../../api/client';
import Toast from '../../components/Toast';

const STATUS_CONFIG = {
  none: { label: 'No Application', class: 'none', color: '#64748b' },
  draft: { label: 'Draft', class: 'draft', color: '#38bdf8' },
  pending: { label: 'Pending Approval', class: 'pending', color: '#eab308' },
  accepted: { label: 'Accepted', class: 'allocated', color: '#10b981' },
  rejected: { label: 'Rejected', class: 'rejected', color: '#ef4444' },
};

const getStatusConfig = (prop) => {
  if (prop.status === 'accepted') {
    if (prop.student_confirmed === 1) {
      return { label: 'Allocated (Confirmed)', class: 'allocated', color: '#10b981' };
    } else {
      return { label: 'Supervisor Accepted (Action Required)', class: 'action-required', color: '#eab308' };
    }
  }
  return STATUS_CONFIG[prop.status] || STATUS_CONFIG.none;
};

export default function ProposalStatus() {
  const { user } = useAuth();
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showPDFPreview, setShowPDFPreview] = useState(false);
  
  // Rejection modal state
  const [rejectingProposal, setRejectingProposal] = useState(null);
  const [remarks, setRemarks] = useState('');

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await getStudentStatus(user.name);
      setProposals(Array.isArray(res.data) ? res.data : [res.data]);
    } catch {
      setToast('Failed to load application status.');
    } finally {
      setLoading(false);
    }
  };

  const toTitleCase = (str) => {
    if (!str) return '';
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.name]);



  // Accept modal state
  const [acceptingProposal, setAcceptingProposal] = useState(null);

  const handleOpenAcceptModal = (prop) => {
    setAcceptingProposal(prop);
  };

  const handleConfirmAccept = async () => {
    if (!acceptingProposal) return;
    try {
      await acceptMatch(acceptingProposal.project_id, acceptingProposal.supervisor_id);
      setToast('Allocation finalized and confirmed successfully!');
      setAcceptingProposal(null);
      fetchStatus();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to accept supervisor.';
      setToast(errMsg);
    }
  };

  const handleReuploadPDF = async (e, prop) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setToast('Only PDF files are allowed.');
      return;
    }
    
    try {
      await submitProposal(prop.project_id, prop.supervisor_id, file, prop.similarity_score, prop.originality_score, prop.frequency_score);
      setToast('Proposal PDF reuploaded successfully!');
      fetchStatus();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to reupload proposal.';
      setToast(errMsg);
    }
  };

  const handleOpenRejectModal = (prop) => {
    setRejectingProposal(prop);
    setRemarks('');
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!remarks.trim()) {
      setToast('Please enter your remarks for rejection.');
      return;
    }

    try {
      await rejectMatch(rejectingProposal.project_id, rejectingProposal.supervisor_id, remarks.trim());
      setToast('Proposal successfully rejected.');
      setRejectingProposal(null);
      fetchStatus();
    } catch {
      setToast('Failed to reject proposal.');
    }
  };

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Application Status</h1>
          <p>Check supervisor approval status for your project proposals.</p>
        </div>
        <button className="btn-secondary" onClick={fetchStatus} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </header>

      {loading && proposals.length === 0 ? (
        <div className="glass-card loading-panel" style={{ padding: '40px' }}>
          <div className="spinner-glow"></div>
          <p>Loading status...</p>
        </div>
      ) : proposals.length === 0 ? (
        <div className="glass-card empty-state" style={{ padding: '40px', textAlign: 'center' }}>
          <h3>No Active Applications</h3>
          <p style={{ color: '#cbd5e1', marginBottom: '20px' }}>
            You have not submitted any project proposals yet.
          </p>
          <Link to="/student/validate" className="btn-primary">Start Title Validation</Link>
        </div>
      ) : (
        <div className="proposals-list" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {proposals.map((prop, index) => {
            const cfg = getStatusConfig(prop);
            return (
              <div key={index} className="glass-card status-card" style={{ marginBottom: 0 }}>
                <div className="status-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: cfg.color, boxShadow: `0 0 10px ${cfg.color}` }}></div>
                    <div>
                      <span className={`status-badge-custom ${cfg.class}`}>{cfg.label}</span>
                      <h2 style={{ fontFamily: 'var(--font-title)', marginTop: '8px', fontSize: '20px' }}>
                        {toTitleCase(prop.title)}
                      </h2>
                    </div>
                  </div>
                  
                  {/* Action Buttons for Student */}
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {prop.status !== 'rejected' && prop.student_confirmed === 0 && (
                      <label className="btn-secondary" style={{ padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
                        Reupload PDF
                        <input 
                          type="file" 
                          accept="application/pdf" 
                          style={{ display: 'none' }} 
                          onChange={(e) => handleReuploadPDF(e, prop)} 
                        />
                      </label>
                    )}
                    {prop.status === 'accepted' && prop.student_confirmed === 0 && (
                      <>
                        <button 
                          className="btn-accept-student" 
                          style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '8px' }}
                          onClick={() => handleOpenAcceptModal(prop)}
                        >
                          ✓ Accept SV
                        </button>
                        <button 
                          className="btn-reject-student" 
                          style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '8px' }}
                          onClick={() => handleOpenRejectModal(prop)}
                        >
                          ✕ Reject SV
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="status-details" style={{ marginTop: '20px', gridTemplateColumns: prop.status === 'draft' ? 'repeat(3, 1fr)' : 'repeat(6, 1fr)' }}>
                  <div className="status-detail-item">
                    <span className="detail-label">Research Area</span>
                    <span className="area-tag">{prop.project_area || 'N/A'}</span>
                  </div>
                  <div className="status-detail-item">
                    <span className="detail-label">Supervisor</span>
                    <span>{prop.supervisor_name || 'Not selected'}</span>
                  </div>
                  <div className="status-detail-item">
                    <span className="detail-label">Student ID</span>
                    <span>{user?.studentId || 'N/A'}</span>
                  </div>
                  {prop.status !== 'draft' && prop.similarity_score !== undefined && prop.similarity_score !== null && (
                    <>
                      <div className="status-detail-item">
                        <span className="detail-label">Final Score</span>
                        <strong style={{ color: 'var(--accent-gold)', fontSize: '14.5px' }}>
                          {prop.similarity_score}%
                        </strong>
                      </div>
                      <div className="status-detail-item">
                        <span className="detail-label">Originality Score</span>
                        <strong style={{ color: 'var(--color-success, #10b981)', fontSize: '14.5px' }}>
                          {prop.originality_score !== null && prop.originality_score !== undefined 
                            ? `${prop.originality_score}%` 
                            : 'N/A'}
                        </strong>
                      </div>
                      <div className="status-detail-item">
                        <span className="detail-label">Frequency Score</span>
                        <strong style={{ color: 'var(--color-warning, #eab308)', fontSize: '14.5px' }}>
                          {prop.frequency_score !== null && prop.frequency_score !== undefined 
                            ? `${Math.round(100 - prop.frequency_score)}%` 
                            : 'N/A'}
                        </strong>
                      </div>
                    </>
                  )}
                </div>

                {prop.proposal_text && (
                  <div className="proposal-preview" style={{ marginTop: '20px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>Project Proposal</h4>
                    {prop.proposal_text.toLowerCase().endsWith('.pdf') ? (
                      <div style={{ background: 'rgba(255, 255, 255, 0.06)', padding: '12px 16px', borderRadius: '6px', border: '1px solid rgba(255, 255, 255, 0.15)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Proposal is uploaded as a PDF document.</span>
                        </div>
                        <a 
                          href={`http://127.0.0.1:5000${prop.proposal_text}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn-secondary"
                          style={{ textDecoration: 'none', padding: '6px 12px', fontSize: '12px', color: 'var(--accent-gold)' }}
                        >
                          Open Proposal PDF
                        </a>
                      </div>
                    ) : (
                      <p style={{ whiteSpace: 'pre-wrap', fontSize: '13px', margin: 0 }}>{prop.proposal_text}</p>
                    )}
                  </div>
                )}

                {prop.status === 'accepted' && prop.student_confirmed === 1 && (
                  <div className="status-info-box status-info-accepted" style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                      <span className="status-info-icon" style={{ fontSize: '16px', fontWeight: 'bold' }}>✓</span>
                      <div>
                        <strong>Congratulations!</strong>
                        <p style={{ fontSize: '13px', marginTop: '4px' }}>
                          Your final project allocation has been officially confirmed by both you and your supervisor. You are ready to start your FYP!
                        </p>
                      </div>
                    </div>
                    <button 
                      className="btn-primary" 
                      style={{ background: '#10b981', padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}
                      onClick={() => setShowPDFPreview(true)}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14 2 14 8 20 8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10 9 9 9 8 9"></polyline>
                      </svg>
                      View Mutual Acceptance Form
                    </button>
                  </div>
                )}
                {prop.status === 'rejected' && prop.remarks && (
                  <div className="status-info-box status-info-rejected" style={{ marginTop: '20px' }}>
                    <span className="status-info-icon" style={{ fontSize: '16px', fontWeight: 'bold' }}>✕</span>
                    <div>
                      <strong>
                        {prop.remarks.startsWith("Supervisor:") 
                          ? "Rejected by Supervisor" 
                          : prop.remarks.startsWith("Student:") 
                            ? "Rejected by Student" 
                            : "Rejection Remarks/Notes"}
                        :
                      </strong>
                      <p style={{ fontSize: '13px', marginTop: '4px' }}>
                        {prop.remarks.replace(/^(Supervisor|Student):\s*/, "")}
                      </p>
                    </div>
                  </div>
                )}

                {prop.status === 'draft' && (
                  <div className="status-info-box status-info-draft" style={{ marginTop: '20px' }}>
                    <span className="status-info-icon" style={{ fontSize: '16px', fontWeight: 'bold' }}>ℹ</span>
                    <div>
                      <strong>Draft Title Checked</strong>
                      <p style={{ fontSize: '13px', marginTop: '4px' }}>
                        You have validated this title, but have not selected a supervisor or submitted a mini proposal yet.
                      </p>
                      <Link 
                        to="/student/validate" 
                        state={{ prefilledTitle: prop.title }}
                        className="btn-primary" 
                        style={{ marginTop: '12px', display: 'inline-flex', padding: '8px 16px', fontSize: '13px' }}
                      >
                        Continue Proposal
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Accept Confirmation Modal */}
      {acceptingProposal && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div className="glass-card" style={{ maxWidth: '500px', width: '100%', padding: '28px', background: 'linear-gradient(135deg, rgba(35, 27, 80, 0.98) 0%, rgba(65, 30, 100, 0.98) 100%)', border: '1px solid rgba(248, 184, 19, 0.3)', borderRadius: '16px', boxShadow: '0 16px 40px rgba(0,0,0,0.5)' }}>
            <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: '14px', color: '#ffffff', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.2)', width: '28px', height: '28px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>✓</span>
              Confirm Supervisor Acceptance
            </h3>
            <p style={{ color: 'rgba(255, 255, 255, 0.85)', fontSize: '14px', lineHeight: '1.6', marginBottom: '20px' }}>
              Are you sure you want to accept <strong>{acceptingProposal.supervisor_name}</strong> for the project:
              <br/><em style={{ color: 'var(--accent-gold)', display: 'block', marginTop: '6px', fontWeight: '600' }}>"{toTitleCase(acceptingProposal.title)}"</em>
            </p>
            
            <div style={{ fontSize: '13px', color: '#fbbf24', background: 'rgba(251, 191, 36, 0.1)', padding: '12px 14px', borderRadius: '10px', marginBottom: '24px', border: '1px solid rgba(251, 191, 36, 0.25)', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '16px' }}>⚠️</span>
              <span>This will finalize your supervisor allocation and automatically decline any other active requests for this project.</span>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => setAcceptingProposal(null)}
                style={{ padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '13.5px', fontWeight: '600' }}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn-primary" 
                onClick={handleConfirmAccept}
                style={{ background: '#10b981', borderColor: '#10b981', color: '#ffffff', fontWeight: '700', padding: '10px 24px', borderRadius: '8px', cursor: 'pointer', fontSize: '13.5px', boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)' }}
              >
                Confirm & Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal Dialog */}
      {rejectingProposal && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div className="glass-card" style={{ maxWidth: '500px', width: '100%', margin: '20px' }}>
            <h3 style={{ fontFamily: 'var(--font-title)', marginBottom: '12px' }}>Reject Supervisor Match</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '20px' }}>
              Are you sure you want to reject the match with <strong>{rejectingProposal.supervisor_name}</strong> for the title: 
              <br/><em>"{toTitleCase(rejectingProposal.title)}"</em>?
            </p>
            <form onSubmit={handleConfirmReject}>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label>Rejection Reason / Remarks</label>
                <textarea
                  className="input-control"
                  rows={4}
                  placeholder="Tell us why you are rejecting this supervisor (e.g. want a different supervisor, changed research topic, etc.)..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-secondary" onClick={() => setRejectingProposal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" style={{ background: 'var(--color-error)' }}>
                  Reject Proposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Toast message={toast} onClose={() => setToast(null)} />

      {showPDFPreview && (
        <div className="modal-overlay" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(8px)',
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card" style={{ maxWidth: '900px', width: '100%', height: '85vh', display: 'flex', flexDirection: 'column', padding: '20px', background: 'var(--bg-secondary)', border: '1px solid var(--card-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-title)', margin: 0, color: 'var(--text-primary)', fontSize: '18px' }}>F1 - Mutual Acceptance Form</h3>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>Preview the form below. Click "Download Form" to save it locally.</p>
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <a 
                  href="/F1-Mutual-Acceptance-Form.pdf" 
                  download="F1-Mutual-Acceptance-Form.pdf" 
                  className="btn-primary"
                  style={{ textDecoration: 'none', padding: '8px 16px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#10b981', color: 'white', borderRadius: '4px', border: 'none', fontWeight: '500', cursor: 'pointer' }}
                >
                  Download Form
                </a>
                <button 
                  className="btn-secondary" 
                  onClick={() => setShowPDFPreview(false)}
                  style={{ padding: '8px 16px', fontSize: '13px', borderRadius: '4px', cursor: 'pointer' }}
                >
                  Close
                </button>
              </div>
            </div>
            <div style={{ flex: 1, background: '#ffffff', borderRadius: '6px', overflow: 'hidden' }}>
              <iframe 
                src="/F1-Mutual-Acceptance-Form.pdf" 
                title="F1 Acceptance Form PDF" 
                width="100%" 
                height="100%" 
                style={{ border: 'none' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
