import React, { useState } from 'react';
import { ArrowLeft, Volume2, Check } from 'lucide-react';

export default function AIReviewCentreScreen({ onBack, onRecordConfirmed }) {
  const [amount1, setAmount1] = useState('500');
  const [card1Confirmed, setCard1Confirmed] = useState(false);

  return (
    <div className="screen-content">
      <div className="header-bar">
        <button className="icon-btn" onClick={onBack}>
          <ArrowLeft size={22} />
        </button>
        <span className="header-title">AI review centre</span>
      </div>

      <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
        AI review centre
      </h1>
      <p className="screen-subtitle" style={{ marginBottom: '14px' }}>
        You decide what gets recorded.
      </p>

      {/* Advisory Amber Banner */}
      <div style={{
        backgroundColor: 'var(--color-amber-soft)',
        border: '1px solid var(--color-amber-border)',
        borderRadius: 'var(--radius-xl)',
        padding: '16px',
        marginBottom: '16px'
      }}>
        <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--color-amber-text)', marginBottom: '4px' }}>
          3 entries need a decision
        </h3>
        <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
          AI suggestions only. Nothing here is added to your accounts until you confirm.
        </p>
      </div>

      {/* Review Card 1: Unclear Amount */}
      <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>
          1 of 3 • Unclear amount
        </div>

        <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '4px' }}>
          ₹500 or ₹5,000?
        </h3>
        <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginBottom: '10px' }}>
          “Meena paid five...” • today, 2:14 PM
        </div>

        <div style={{
          fontSize: '12px',
          color: 'var(--color-ink)',
          lineHeight: 1.45,
          backgroundColor: '#edf5f0',
          padding: '10px 12px',
          borderRadius: 'var(--radius-md)',
          marginBottom: '12px'
        }}>
          <strong>Why review?</strong> Shop noise covered the end of the amount. No payment recorded.
        </div>

        <button
          style={{
            width: '100%',
            height: '42px',
            backgroundColor: '#edf5f0',
            border: 'none',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            color: 'var(--color-brand)',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            marginBottom: '12px'
          }}
          onClick={() => alert("Playing original shop audio clip...")}
        >
          <Volume2 size={16} /> Listen to original
        </button>

        {!card1Confirmed ? (
          <div>
            <div className="input-card" style={{ marginBottom: '10px' }}>
              <div className="input-sub">Confirm amount received</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', margin: '2px 0' }}>
                <span style={{ fontSize: '16px', fontWeight: 700 }}>₹</span>
                <input
                  type="number"
                  value={amount1}
                  onChange={(e) => setAmount1(e.target.value)}
                  style={{ fontSize: '16px', fontWeight: 700 }}
                />
              </div>
            </div>

            <button
              className="btn-primary"
              onClick={() => {
                setCard1Confirmed(true);
                onRecordConfirmed && onRecordConfirmed({ amount: amount1, customer: 'Meena Joshi' });
              }}
              style={{ minHeight: '46px', fontSize: '14px' }}
            >
              Confirm amount & record payment
            </button>
          </div>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: 'var(--color-brand)',
            fontWeight: 700,
            fontSize: '13px'
          }}>
            <Check size={18} /> Confirmed ₹{amount1} recorded
          </div>
        )}
      </div>

      {/* Review Card 2: Possible Duplicate */}
      <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
        <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>
          2 of 3 • Possible duplicate
        </div>

        <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '4px' }}>
          Ramesh • ₹250 cash
        </h3>
        <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>
          Recorded at 11:30 AM. Another entry exists at 11:20 AM.
        </div>
      </div>
    </div>
  );
}
