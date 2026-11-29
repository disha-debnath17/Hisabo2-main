import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

export default function ChangePromiseScreen({ onBack, onSaveNewDate }) {
  const [newDate, setNewDate] = useState('Wednesday, 18 Nov 2026');
  const [newTime, setNewTime] = useState('6:00 PM');
  const [reason, setReason] = useState('Customer requested one more day');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newDate.trim() || !newTime.trim() || !reason.trim()) {
      alert('Complete all required fields.');
      return;
    }
    onSaveNewDate({ newDate, newTime, reason });
  };

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Change promise</span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
          Plans can change.
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '14px' }}>
          Reschedule Ramesh's ₹500 payment promise.
        </p>

        {/* Current Due Date Box */}
        <div style={{
          backgroundColor: 'var(--color-amber-soft)',
          borderRadius: 'var(--radius-lg)',
          padding: '14px 16px',
          marginBottom: '16px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-amber-text)' }}>
              CURRENT DUE DATE
            </span>
            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--color-ink)' }}>
              Today, 6:00 PM
            </span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
            The original promise stays in its history.
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-card">
            <div className="input-sub">New date *</div>
            <input
              type="text"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">New time *</div>
            <input
              type="text"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">Reason *</div>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Customer requested one more day"
              required
            />
          </div>

          {/* Reassurance Box */}
          <div style={{
            backgroundColor: '#edf5f0',
            borderRadius: 'var(--radius-lg)',
            padding: '14px 16px',
            marginTop: '16px'
          }}>
            <h4 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-brand)', marginBottom: '4px' }}>
              Still a promise. Not a payment.
            </h4>
            <p style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
              ₹1,250 remains to collect. Moving the date does not change Ramesh's balance.
            </p>
          </div>
        </form>
      </div>

      <div style={{ marginTop: '20px' }}>
        <button className="btn-primary" onClick={handleSubmit}>
          Save new date
        </button>
      </div>
    </div>
  );
}
