import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { analyzeTitle, submitProposal, getStudentStatus } from '../../api/client';
import Toast from '../../components/Toast';

export default function ValidateTitle() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [title, setTitle] = useState(location.state?.prefilledTitle || '');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [selectedSvId, setSelectedSvId] = useState(null);
  const [proposalFile, setProposalFile] = useState(null);
  const [step, setStep] = useState('input');
  const [toast, setToast] = useState(null);
  const [showAllSupervisors, setShowAllSupervisors] = useState(false);
  const [hasSupervisor, setHasSupervisor] = useState(false);

  useEffect(() => {
    getStudentStatus(user.name)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [res.data];
        const assigned = list.some(prop => prop.status === 'accepted' && prop.student_confirmed === 1);
        setHasSupervisor(assigned);
      })
      .catch(() => {});
  }, [user.name]);

  const bestScore = results?.lecturers?.[0]?.final_score ?? 0;
  const canProceed = bestScore >= 50;
  const showAllScoresWarning = bestScore < 50;
  const showLowScoreWarning = bestScore >= 50 && bestScore < 80;

  const lecturersToDisplay = showAllSupervisors
    ? results?.lecturers
    : results?.lecturers?.slice(0, 3);

  const hasMoreSupervisors = (results?.lecturers?.length ?? 0) > 3;

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setToast('Please enter the project title!');
      return;
    }

    setLoading(true);
    setResults(null);
    setSelectedSvId(null);
    setStep('input');
    setShowAllSupervisors(false);

    try {
      const res = await analyzeTitle(title.trim(), user.name);
      setTimeout(() => {
        setResults(res.data);
        setLoading(false);
        setStep('results');
        setToast('Title analysis completed!');
      }, 3200);
    } catch {
      setLoading(false);
      setToast('Failed to process title. Please ensure the server is active.');
    }
  };

  const handleSelectSupervisor = (svId) => {
    if (hasSupervisor) {
      setToast('You already have an assigned supervisor. Supervisor selection is disabled.');
      return;
    }
    if (!canProceed) return;
    setSelectedSvId(svId);
    setStep('proposal');
  };

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    if (!proposalFile) {
      setToast('Please upload a proposal PDF file.');
      return;
    }
    try {
      await submitProposal(
        results.project_id, 
        selectedSvId, 
        proposalFile,
        selectedLecturer?.final_score,
        selectedLecturer?.scores?.originality,
        selectedLecturer?.scores?.frequency
      );
      setToast('Proposal PDF uploaded successfully! Awaiting supervisor approval.');
      setStep('submitted');
      setTimeout(() => navigate('/student/status'), 1500);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to submit proposal.';
      setToast(errMsg);
    }
  };

  const selectedLecturer = results?.lecturers?.find((l) => l.supervisor_id === selectedSvId);

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>FYP Title Validation</h1>
          <p>Smart analysis of title originality and supervisor matching.</p>
        </div>
        <div className="header-meta">Academic Year: 2026/2027</div>
      </header>

      {(step === 'input' || step === 'results') && (
        <div className="glass-card">
          <form onSubmit={handleAnalyze}>
            <div className="form-group">
              <label>Proposed Project Title</label>
              <input
                type="text"
                className="input-control"
                placeholder="Enter full FYP title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={loading}
              />
            </div>
            <div style={{ textAlign: 'right' }}>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Analyzing...' : 'Check Title'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading && (
        <div className="glass-card loading-panel" style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
          <div className="spinner-glow"></div>
        </div>
      )}

      {results && !loading && step !== 'proposal' && step !== 'submitted' && (
        <div className="analysis-results-grid">
          <div className="glass-card">
            <div className="result-card-header">
              <div className="project-meta-info">
                <h2>{results.title}</h2>
                <span>Proposed by: <strong>{user.name}</strong></span>
              </div>
              <span className="area-tag">{results.project_area}</span>
            </div>

            <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ fontSize: '15px', fontWeight: 600, color: '#e2e8f0' }}>
                Final Score:
              </span>
              <span className={`match-badge ${
                bestScore >= 80 ? 'strong' : bestScore >= 50 ? 'moderate' : 'weak'
              }`}>
                {bestScore}%
              </span>
              <span className={`match-badge ${
                results.match_status.includes('Strong') ? 'strong' :
                results.match_status.includes('Moderate') ? 'moderate' : 'weak'
              }`}>
                {results.match_status}
              </span>
            </div>

            {showAllScoresWarning && (
              <div className="alert-warning" style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--color-error)' }}>
                <span className="alert-warning-icon">⚠️</span>
                <div>
                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                    Weak final score detected. You cannot proceed with this title. Please choose a more original topic.
                  </p>
                </div>
              </div>
            )}

            {showLowScoreWarning && (
              <div className="alert-warning">
                <span className="alert-warning-icon">⚠️</span>
                <div>
                  <strong>Moderate Score Detected (50–80%)</strong>
                  <p style={{ marginTop: '4px', fontSize: '13px' }}>
                    You can still select a supervisor, but please note that the supervisor may not accept your proposal due to moderate originality score.
                  </p>
                </div>
              </div>
            )}

            <div className="indicators-row">
              <div className="indicator-metric">
                <div className={`indicator-metric-value ${
                  results.indicators.originality >= 70 ? 'success' :
                  results.indicators.originality >= 40 ? 'warning' : 'error'
                }`}>
                  {results.indicators.originality}%
                </div>
                <div className="indicator-metric-label">Originality</div>
              </div>
              <div className="indicator-metric">
                <div className={`indicator-metric-value ${
                  results.indicators.frequency === 0 ? 'success' : 'warning'
                }`}>
                  {results.indicators.frequency}%
                </div>
                <div className="indicator-metric-label">Frequency</div>
              </div>
            </div>

            {canProceed ? (
              <>
                <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '20px', margin: '24px 0 18px' }}>
                  Recommended Supervisors
                </h3>
                {hasSupervisor && (
                  <div className="alert-warning" style={{ marginBottom: '18px', background: 'rgba(234, 179, 8, 0.08)', borderColor: 'rgba(234, 179, 8, 0.15)', color: 'var(--color-warning, #eab308)' }}>
                    <span className="alert-warning-icon">⚠️</span>
                    <div>
                      <strong>Supervisor Already Assigned</strong>
                      <p style={{ marginTop: '4px', fontSize: '13px', color: 'var(--text-primary)' }}>
                        You have already finalized and accepted a supervisor allocation. Title validation is permitted, but supervisor selection is locked.
                      </p>
                    </div>
                  </div>
                )}
                <div className="supervisors-grid">
                  {lecturersToDisplay?.map((r) => (
                    <div key={r.supervisor_id} className="supervisor-card">
                      <div className="supervisor-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <span className="supervisor-name" style={{ fontSize: '15px' }}>{r.supervisor}</span>
                        {r.capacity !== undefined && (
                          <span className="match-score-badge">
                            {r.capacity - r.current_load} {r.capacity - r.current_load === 1 ? 'slot' : 'slots'}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '14px', marginBottom: '12px', lineHeight: '1.5' }}>
                        <strong style={{ color: 'var(--accent-gold)', fontWeight: '700' }}>Expertise:</strong>{' '}
                        <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{r.expertise}</span>
                      </div>

                      {r.capacity !== undefined && (
                        <div className="capacity-tracker" style={{ marginTop: '10px', marginBottom: '16px' }}>
                          <div className="capacity-labels" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <span style={{ fontSize: '14px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <span className="quota-label-gold">Quota:</span>{' '}
                              <strong className="quota-value-white">{r.current_load}/{r.capacity}</strong>
                            </span>
                          </div>
                          <div className="capacity-bar-bg" style={{ height: '8px', borderRadius: '4px', backgroundColor: 'var(--bg-tertiary)' }}>
                            <div
                              className="capacity-bar-fill"
                              style={{
                                width: `${Math.min((r.current_load / r.capacity) * 100, 100)}%`,
                                height: '100%',
                                borderRadius: '4px',
                                background: r.current_load >= r.capacity ? 'var(--color-error)' : 'linear-gradient(90deg, var(--accent-primary) 0%, var(--accent-secondary) 100%)',
                                transition: 'width 0.4s ease'
                              }}
                            />
                          </div>
                        </div>
                      )}
 
                      <button 
                        className="btn-select" 
                        onClick={() => handleSelectSupervisor(r.supervisor_id)}
                        style={hasSupervisor ? { opacity: 0.5, cursor: 'not-allowed', filter: 'grayscale(1)' } : {}}
                      >
                        Select Supervisor
                      </button>
                    </div>
                  ))}
                </div>
                {hasMoreSupervisors && (
                  <div style={{ textAlign: 'center', marginTop: '24px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setShowAllSupervisors(!showAllSupervisors)}
                      style={{ padding: '10px 24px', fontSize: '14px' }}
                    >
                      {showAllSupervisors ? 'Hide' : 'Others'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div style={{ marginTop: '24px', textAlign: 'center' }}>
                <button className="btn-primary" onClick={() => { setResults(null); setStep('input'); }}>
                  Try Another Title
                </button>
              </div>
            )}
          </div>

          <div className="glass-card">
            <h3 className="similar-titles-title">Closest Reference Projects</h3>
            <div className="similar-titles-list">
              {results.suggested_titles?.map((t, i) => (
                <div key={i} className={`similar-title-item ${t.similarity >= 0.8 ? 'high-similarity' : ''}`}>
                  <div className="similar-title-text">{t.title}</div>
                  <div className="similar-title-meta">
                    <span>Similarity</span>
                    <span className={`sim-pct-badge ${
                      t.similarity >= 0.8 ? 'high' : t.similarity >= 0.5 ? 'mid' : 'low'
                    }`}>
                      {(t.similarity * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 'proposal' && selectedLecturer && (
        <div className="glass-card">
          <h2 style={{ fontFamily: 'var(--font-title)', marginBottom: '8px' }}>Submit Project Proposal</h2>
          <p style={{ color: '#cbd5e1', marginBottom: '12px', fontSize: '14.5px' }}>
            Selected supervisor: <strong>{selectedLecturer.supervisor}</strong>
          </p>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.06)', padding: '6px 12px', borderRadius: '6px', border: '1px solid rgba(255, 255, 255, 0.12)', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Final Score:</span>
              <strong style={{ fontSize: '13px', color: 'var(--accent-gold)' }}>{selectedLecturer.final_score}%</strong>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.06)', padding: '6px 12px', borderRadius: '6px', border: '1px solid rgba(255, 255, 255, 0.12)', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Originality Score:</span>
              <strong style={{ fontSize: '13px', color: 'var(--color-success, #10b981)' }}>{selectedLecturer.scores?.originality}%</strong>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.06)', padding: '6px 12px', borderRadius: '6px', border: '1px solid rgba(255, 255, 255, 0.12)', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#cbd5e1' }}>Frequency Score:</span>
              <strong style={{ fontSize: '13px', color: 'var(--color-warning, #eab308)' }}>
                {selectedLecturer.scores?.frequency !== undefined ? Math.round(100 - selectedLecturer.scores.frequency) : 0}%
              </strong>
            </div>
          </div>

          {showLowScoreWarning && (
            <div className="alert-warning" style={{ marginBottom: '20px' }}>
              <span className="alert-warning-icon">⚠️</span>
              <div>
                <strong>Moderate Originality Warning</strong>
                <p style={{ marginTop: '4px', fontSize: '13px' }}>
                  This title has moderate originality. You can still upload your proposal, but be aware that the supervisor might reject it due to low originality metrics.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmitProposal}>
            <div className="form-group">
              <label>Upload Proposal PDF</label>
              <input
                type="file"
                accept="application/pdf"
                className="input-control"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                      setToast('Only PDF files are allowed.');
                      setProposalFile(null);
                    } else {
                      setProposalFile(file);
                    }
                  }
                }}
                required
              />
              <p style={{ fontSize: '12px', color: '#cbd5e1', marginTop: '6px' }}>
                Please upload your detailed project proposal. Only PDF files are accepted.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn-secondary" onClick={() => setStep('results')}>
                Back
              </button>
              <button type="submit" className="btn-primary">Submit to Supervisor</button>
            </div>
          </form>
        </div>
      )}

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
