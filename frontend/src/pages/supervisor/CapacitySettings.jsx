import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getSupervisors, updateCapacity } from '../../api/client';
import Toast from '../../components/Toast';

export default function CapacitySettings() {
  const { user } = useAuth();
  const [capacity, setCapacity] = useState(5);
  const [currentLoad, setCurrentLoad] = useState(0);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    getSupervisors().then((res) => {
      const sv = res.data.find((s) => s.id === user.supervisorId);
      if (sv) {
        setCapacity(sv.capacity);
        setCurrentLoad(sv.current_load);
      }
    }).catch(() => setToast('Failed to load supervisor data.'));
  }, [user.supervisorId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (capacity < currentLoad) {
      setToast(`Capacity cannot be less than the current load (${currentLoad}).`);
      return;
    }
    setSaving(true);
    try {
      await updateCapacity(user.supervisorId, capacity);
      setToast('Capacity successfully updated!');
    } catch (err) {
      setToast(err.response?.data?.error || 'Failed to update capacity.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <header className="header-panel">
        <div className="header-title">
          <h1>Update Capacity</h1>
          <p>Set the maximum number of students you can guide.</p>
        </div>
      </header>

      <div className="glass-card" style={{ maxWidth: '800px' }}>
        <div className="capacity-summary" style={{ marginBottom: '24px' }}>
          <div className="capacity-labels">
            <span>Current Load</span>
            <span>{currentLoad} / {capacity} students</span>
          </div>
          <div className="capacity-bar-bg">
            <div
              className="capacity-bar-fill"
              style={{ width: `${capacity > 0 ? (currentLoad / capacity) * 100 : 0}%` }}
            />
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '8px' }}>
            Empty slots: {Math.max(0, capacity - currentLoad)}
          </p>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Maximum Capacity</label>
            <input
              type="number"
              className="input-control"
              min={currentLoad || 1}
              max={20}
              value={capacity}
              onChange={(e) => setCapacity(parseInt(e.target.value, 10) || 1)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Capacity'}
          </button>
        </form>
      </div>

      <Toast message={toast} onClose={() => setToast(null)} />
    </div>
  );
}
