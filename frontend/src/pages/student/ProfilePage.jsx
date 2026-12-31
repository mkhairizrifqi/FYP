import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getStudentStatus } from '../../api/client';
import Toast from '../../components/Toast';

export default function ProfilePage() {
  const { user } = useAuth();
  const [allocation, setAllocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getStudentStatus(user.name)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [res.data];
        // Find match where status is accepted and student has confirmed/accepted
        const confirmedMatch = list.find(
          (item) => item.status === 'accepted' && item.student_confirmed === 1
        );
        if (confirmedMatch) {
          setAllocation(confirmedMatch);
        }
        setLoading(false);
      })
      .catch(() => {
        setToast('Failed to load profile allocation details.');
        setLoading(false);
      });
  }, [user.name]);

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>My Profile</h1>
          <p>View your personal information and finalized FYP project details.</p>
        </div>
      </header>

      <div className="glass-card" style={{ maxWidth: '800px', margin: '0 auto', padding: '30px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          {/* Personal Info Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', borderBottom: '1px solid rgba(255, 255, 255, 0.15)', paddingBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#ffffff', margin: 0, fontFamily: 'Outfit' }}>{user.name}</h2>
              <span style={{ fontSize: '14px', color: '#cbd5e1', marginTop: '4px', display: 'inline-block' }}>Student Profile</span>
            </div>
          </div>

          {/* Grid Details */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ fontSize: '12px', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Student ID</label>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff', background: 'rgba(255, 255, 255, 0.08)', padding: '12px 16px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                {user.studentId}
              </div>
            </div>
            
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ fontSize: '12px', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Class Group</label>
              <div style={{ fontSize: '16px', fontWeight: 600, color: '#ffffff', background: 'rgba(255, 255, 255, 0.08)', padding: '12px 16px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                {user.class}
              </div>
            </div>
          </div>

          {/* FYP Allocation Info Section */}
          <div style={{ marginTop: '10px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--accent-gold)', borderBottom: '1px solid rgba(255, 255, 255, 0.15)', paddingBottom: '12px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent-gold)' }}>
                <path d="M22 10v6M2 10l10-5 10 5-10 5z"></path>
                <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"></path>
              </svg>
              Finalized FYP Allocation
            </h3>

            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '20px 0' }}>
                <div className="spinner-glow"></div>
              </div>
            ) : allocation ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: '12px', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Project Title</label>
                  <div style={{ fontSize: '15px', fontWeight: 500, color: '#ffffff', background: 'rgba(255, 255, 255, 0.08)', padding: '14px 18px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.15)', lineHeight: 1.5 }}>
                    {allocation.title}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '12px', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Supervisor Name</label>
                    <div style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff', background: 'rgba(255, 255, 255, 0.08)', padding: '12px 16px', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.15)' }}>
                      {allocation.supervisor_name}
                    </div>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: '12px', color: '#cbd5e1', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Research Area</label>
                    <div style={{ display: 'flex', alignItems: 'center', height: '46px' }}>
                      <span className="area-tag" style={{ fontSize: '12px', padding: '6px 14px' }}>
                        {allocation.project_area}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '30px', borderRadius: '8px', border: '1.5px dashed rgba(255, 255, 255, 0.15)', textAlign: 'center' }}>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '12px', display: 'inline-block', color: 'var(--accent-gold)' }}>
                  <path d="M12 2v20M17 5H7M17 19H7M12 2a5 5 0 0 0-5 5v3c0 1 1 2 2 3l3 2-3 2c-1 1-2 2-2 3v3a5 5 0 0 0 5-5"></path>
                  <path d="M12 22a5 5 0 0 0 5-5v-3c0-1-1-2-2-3l-3-2 3-2c1-1 2-2 2-3V5a5 5 0 0 0-5-5"></path>
                </svg>
                <h4 style={{ margin: '0 0 8px 0', color: '#ffffff', fontSize: '16px' }}>No Confirmed Allocation</h4>
                <p style={{ margin: 0, fontSize: '13.5px', color: '#cbd5e1', lineHeight: '1.5' }}>
                  Your supervisor allocation has not been finalized yet. Please validate your title and accept a supervisor recommendation.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
