import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAssignedStudents } from '../../api/client';
import Toast from '../../components/Toast';

export default function AssignedStudents() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getAssignedStudents(user.supervisorId)
      .then((res) => setStudents(res.data))
      .catch(() => setToast('Failed to load student list.'));
  }, [user.supervisorId]);

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Assigned Students</h1>
          <p>List of students currently guided by you.</p>
        </div>
      </header>

      <div className="glass-card">
        {students.length === 0 ? (
          <div className="empty-state">
            <h3>No Students</h3>
            <p style={{ color: 'var(--text-secondary)' }}>No students have been assigned yet.</p>
          </div>
        ) : (
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Student ID</th>
                  <th>Class</th>
                  <th>Project Title</th>
                  <th>Research Area</th>
                  <th>Proposal PDF</th>
                  <th>Date Assigned</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="name-cell">{s.student_name}</td>
                    <td style={{ fontWeight: 600 }}>{s.student_id || 'N/A'}</td>
                    <td style={{ fontWeight: 500 }}>{s.student_class || 'N/A'}</td>
                    <td style={{ maxWidth: '350px', lineHeight: 1.4 }}>{s.title}</td>
                    <td><span className="area-tag" style={{ fontSize: '12px' }}>{s.project_area}</span></td>
                    <td>
                      {s.proposal_text ? (
                        <a 
                          href={`http://127.0.0.1:5000${s.proposal_text}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn-secondary"
                          style={{ textDecoration: 'none', padding: '4px 8px', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        >
                          Open PDF
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>No file</span>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                      {new Date(s.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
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
