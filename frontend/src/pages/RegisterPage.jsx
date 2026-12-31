import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerStudent } from '../api/client';
import Toast from '../components/Toast';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [className, setClassName] = useState('CS2305A');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toast, setToast] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!studentId.trim()) {
      setError('Please enter your Student ID.');
      return;
    }
    if (!className) {
      setError('Please select your class.');
      return;
    }
    if (!password) {
      setError('Please enter a password.');
      return;
    }

    try {
      await registerStudent(name.trim(), studentId.trim(), className, password);
      setSuccess('Registration successful! Redirecting to login page...');
      setToast('Registration successful!');
      setTimeout(() => {
        navigate('/login/student');
      }, 2000);
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed. Please try again.';
      setError(msg);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card" style={{ padding: '24px 32px', maxWidth: '420px' }}>
        {/* Back to Homepage navigation */}
        <div style={{ marginBottom: '12px' }}>
          <Link to="/" style={{ textDecoration: 'none', color: 'var(--accent-gold)', fontSize: '12.5px', fontWeight: '500', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            &larr; Back to Homepage
          </Link>
        </div>

        <div className="login-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px', marginBottom: '16px' }}>
          <div className="brand-icon" style={{ width: '70px', height: '70px', margin: '0 auto' }}>
            <img src="/icon.png" alt="UiTM Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div>
            <h1 style={{ fontFamily: 'var(--font-title)', fontSize: '22px', fontWeight: '800', color: '#ffffff', margin: 0 }}>
              <span style={{ color: 'var(--accent-gold)' }}>FY</span>Pulse
            </h1>
            <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginTop: '2px' }}>
              Universiti Teknologi MARA
            </span>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12.5px', marginTop: '6px', fontWeight: '500' }}>
              Student Account Registration
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', marginBottom: '4px' }}>Full Name</label>
            <input
              type="text"
              className="input-control"
              style={{ padding: '10px 14px', fontSize: '13.5px' }}
              placeholder="e.g., Ahmad bin Ali"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', marginBottom: '4px' }}>Student ID / Matric No.</label>
            <input
              type="text"
              className="input-control"
              style={{ padding: '10px 14px', fontSize: '13.5px' }}
              placeholder="e.g., 2022841234"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', marginBottom: '4px' }}>Class</label>
            <select
              className="input-control"
              style={{ padding: '10px 14px', fontSize: '13.5px', height: 'auto' }}
              value={className}
              onChange={(e) => setClassName(e.target.value)}
            >
              <option value="CS2305A">CS2305A</option>
              <option value="CS2305B">CS2305B</option>
              <option value="CS2305C">CS2305C</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '11px', marginBottom: '4px' }}>Password</label>
            <input
              type="password"
              className="input-control"
              style={{ padding: '10px 14px', fontSize: '13.5px' }}
              placeholder="Create your password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="login-error" style={{ marginBottom: '10px', fontSize: '13px' }}>{error}</div>}
          {success && <div style={{ color: 'var(--color-success)', fontSize: '13px', marginBottom: '10px', fontWeight: 600 }}>{success}</div>}

          <button type="submit" className="btn-primary login-submit" style={{ marginTop: '4px', padding: '10px 20px', fontSize: '14.5px', background: 'var(--accent-gold)', color: '#1e293b' }}>
            Register Account
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login/student" style={{ color: 'var(--accent-primary)', fontWeight: 600, textDecoration: 'none' }}>Log In</Link>
        </p>

        <p className="login-footer" style={{ marginTop: '16px', fontSize: '11px' }}>Academic Year 2026/2027</p>
      </div>
      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
