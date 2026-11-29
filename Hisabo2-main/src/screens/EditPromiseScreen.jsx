import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';

export default function EditPromiseScreen({ onBack, onApply, onRemove }) {
  const [customer, setCustomer] = useState('Sunita Shah • mobile ending 8421');
  const [amount, setAmount] = useState('500');
  const [date, setDate] = useState('Wednesday, 18 Nov 2026');
  const [time, setTime] = useState('6:00 PM');

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Edit payment promise</span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
          You have the final say.
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '14px' }}>
          Correct the details before saving your memory.
        </p>

        {/* Quote Context Box */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-lg)',
          padding: '12px 14px',
          marginBottom: '16px'
        }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '2px' }}>
            “She'll pay ₹500 tomorrow.”
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
            A time was not mentioned.
          </div>
        </div>

        {/* Customer Input */}
        <div className="input-card">
          <div className="input-sub">Customer</div>
          <input
            type="text"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
          />
        </div>

        {/* Promised Amount */}
        <div className="input-card">
          <div className="input-sub">Promised amount</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', margin: '2px 0' }}>
            <span style={{ fontSize: '16px', fontWeight: 700 }}>₹</span>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
        </div>

        {/* Date */}
        <div className="input-card">
          <div className="input-sub">Date</div>
          <input
            type="text"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        {/* Time */}
        <div className="input-card" style={{ marginBottom: '12px' }}>
          <div className="input-sub">Time • tap to change</div>
          <input
            type="text"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>

        {/* Amber Advisory Box */}
        <div style={{
          backgroundColor: 'var(--color-amber-soft)',
          borderRadius: 'var(--radius-lg)',
          padding: '12px 14px',
          marginBottom: '16px'
        }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-amber-text)', marginBottom: '2px' }}>
            6:00 PM was suggested, not heard.
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
            Choose a time that matches the conversation.
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
        <button className="btn-primary" onClick={() => onApply({ customer, amount, date, time })}>
          Apply changes
        </button>
        <button
          className="btn-secondary"
          onClick={onRemove}
          style={{ backgroundColor: '#edf5f0', color: 'var(--color-ink-muted)' }}
        >
          Remove this suggestion
        </button>
      </div>
    </div>
  );
}
