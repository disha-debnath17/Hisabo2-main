import React from 'react';
import { ArrowLeft, Edit3 } from 'lucide-react';

export default function ReviewPromiseScreen({ onBack, onSavePromise, onEdit, onSpeakAgain }) {
  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '4px' }}>
          Review what I heard
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '18px' }}>
          Speak naturally. Stay in control.
        </p>

        {/* You Said Card */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-xl)',
          padding: '18px',
          marginBottom: '16px'
        }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
            YOU SAID
          </div>
          <p style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--color-ink)',
            lineHeight: 1.45,
            marginBottom: '14px'
          }}>
            “Ramesh said he'll pay five hundred tomorrow evening.”
          </p>
          <button
            onClick={onSpeakAgain}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-brand)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              padding: 0
            }}
          >
            Speak again
          </button>
        </div>

        {/* AI Suggestion Card */}
        <div className="card" style={{ padding: '16px 18px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span className="pill-badge amber" style={{ fontSize: '10px' }}>
              AI suggestion • not saved
            </span>
            <button className="btn-link" onClick={onEdit} style={{ fontSize: '12px' }}>
              <Edit3 size={12} /> Edit
            </button>
          </div>

          <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '12px' }}>
            I heard a payment promise
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Customer</span>
              <span style={{ fontWeight: 700, color: 'var(--color-ink)' }}>Ramesh Patel</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Amount promised</span>
              <span style={{ fontWeight: 800, color: 'var(--color-ink)' }}>₹500</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>When</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>19 Nov • 6 PM</span>
            </div>
          </div>

          <div style={{
            backgroundColor: 'var(--color-amber-soft)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 12px',
            fontSize: '11px',
            color: 'var(--color-ink)',
            lineHeight: 1.4
          }}>
            <strong>I used 6 PM for “evening”.</strong>
            <br />Change it if you meant a different time.
          </div>
        </div>

        <p style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45, padding: '0 4px' }}>
          No money has been received. Saving this will not change the customer's balance.
        </p>
      </div>

      <div style={{ marginTop: '20px' }}>
        <button className="btn-primary" onClick={onSavePromise}>
          Save as a promise
        </button>
      </div>
    </div>
  );
}
