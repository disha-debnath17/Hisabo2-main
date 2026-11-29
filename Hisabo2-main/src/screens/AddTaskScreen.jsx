import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

export default function AddTaskScreen({ onBack, onSaveTask }) {
  const [title, setTitle] = useState('Call the rice supplier');
  const [date, setDate] = useState('Today, 17 Nov 2026');
  const [time, setTime] = useState('11:00 AM');
  const [note, setNote] = useState('Ask about the next delivery');
  const [remindMe, setRemindMe] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !date.trim() || !time.trim() || !note.trim()) {
      alert('Complete all required fields.');
      return;
    }
    onSaveTask({ title, date, time, note, remindMe });
  };

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">New shop task</span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
          One less thing to hold.
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '16px' }}>
          Keep a reminder for anything your shop needs.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="input-card">
            <div className="input-sub">What needs to be done? *</div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call supplier"
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">Date *</div>
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">Time *</div>
            <input
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">Note *</div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Ask about discounts"
              required
            />
          </div>

          {/* Remind Me Toggle */}
          <div
            onClick={() => setRemindMe(!remindMe)}
            style={{
              backgroundColor: '#edf5f0',
              borderRadius: 'var(--radius-lg)',
              padding: '14px 16px',
              marginTop: '12px',
              cursor: 'pointer'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-ink)' }}>
                Remind me
              </span>
              <span className="pill-badge green" style={{ fontSize: '11px', padding: '3px 10px' }}>
                {remindMe ? 'On' : 'Off'}
              </span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.4 }}>
              At the scheduled time. Enable notifications in your phone's settings to get alerts.
            </div>
          </div>

          <div style={{ marginTop: '14px', fontSize: '11px', color: 'var(--color-ink-muted)', padding: '0 4px' }}>
            Tasks don't change any customer's balance.
          </div>
        </form>
      </div>

      <div style={{ marginTop: '20px' }}>
        <button className="btn-primary" onClick={handleSubmit}>
          Save task
        </button>
      </div>
    </div>
  );
}
