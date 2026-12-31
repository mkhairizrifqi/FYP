import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginStudent, loginSupervisor } from '../api/client';

export default function LoginPage({ role }) {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [selectedSvId, setSelectedSvId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(user.role === 'supervisor' ? '/supervisor' : '/student');
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (role === 'student') {
      if (!studentId.trim()) {
        setError('Please enter your Student ID.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }
      try {
        const res = await loginStudent(studentId.trim(), password);
        login(res.data);
        navigate('/student');
      } catch (err) {
        const msg = err.response?.data?.error || 'Login failed. Please register first.';
        setError(msg);
      }
    } else {
      if (!selectedSvId.trim()) {
        setError('Please enter your Supervisor ID.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }
      try {
        const res = await loginSupervisor(selectedSvId.trim(), password);
        login(res.data);
        navigate('/supervisor');
      } catch (err) {
        const msg = err.response?.data?.error || 'Login failed. Invalid ID or password.';
        setError(msg);
      }
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        {/* Back to Homepage navigation */}
        <div style={{ marginBottom: '20px' }}>
          <Link to="/" style={{ textDecoration: 'none', color: 'var(--accent-gold)', fontSize: '13px', fontWeight: '500', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            &larr; Back to Homepage
          </Link>
        </div>

        <div className="login-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '12px', marginBottom: '24px' }}>
          <div className="brand-icon" style={{ width: '90px', height: '90px', margin: '0 auto' }}>
            <img src="/icon.png" alt="UiTM Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div>
            <h1 style={{ fontFamily: 'var(--font-title)', fontSize: '26px', fontWeight: '800', color: '#ffffff', margin: 0 }}>
              <span style={{ color: 'var(--accent-gold)' }}>FY</span>Pulse
            </h1>
            <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginTop: '4px' }}>
              Universiti Teknologi MARA
            </span>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginTop: '8px', fontWeight: '500' }}>
              {role === 'student' ? 'Student Login Portal' : 'Supervisor Login Portal'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {role === 'student' ? (
            <>
              <div className="form-group">
                <label>Student ID / Matric No.</label>
                <input
                  type="text"
                  className="input-control"
                  placeholder="e.g., 2022841234"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  className="input-control"
                  placeholder="Enter your password..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label>Supervisor ID</label>
                <input
                  type="text"
                  className="input-control"
                  placeholder="e.g., 89"
                  value={selectedSvId}
                  onChange={(e) => setSelectedSvId(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  className="input-control"
                  placeholder="Enter your password..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </>
          )}

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="btn-primary login-submit" style={{ background: 'var(--accent-gold)', color: '#1e293b' }}>
            Log In
          </button>
        </form>

        {role === 'student' && (
          <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', color: 'var(--text-secondary)' }}>
            Don't have an account? <Link to="/register" style={{ color: 'var(--accent-secondary)', fontWeight: 600, textDecoration: 'none' }}>Register Here</Link>
          </p>
        )}

        <p className="login-footer">Academic Year 2026/2027</p>
      </div>
    </div>
  );
}
