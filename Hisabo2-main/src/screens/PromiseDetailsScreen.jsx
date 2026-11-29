import React from 'react';
import { ArrowLeft } from 'lucide-react';

export default function PromiseDetailsScreen({
  promise,
  onBack,
  onPreviewReminder,
  onChangePromise,
  onRecordPayment
}) {
  const customerName = promise?.name || 'Ramesh Patel';
  const amount = promise?.amount || 500;
  const quote = promise?.quote || "“I'll bring ₹500 tomorrow evening.”";

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Promise details</span>
        </div>

        <div style={{ marginBottom: '10px' }}>
          <span className="pill-badge amber" style={{ fontSize: '10px' }}>
            DUE TODAY
          </span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '2px' }}>
          {customerName}
        </h1>
        <div style={{ fontSize: '13px', color: 'var(--color-ink-muted)', marginBottom: '16px' }}>
          Payment promise
        </div>

        {/* Hero Promised Card */}
        <div className="card hero-green" style={{ marginBottom: '16px' }}>
          <div className="card-title">Promised to pay</div>
          <div className="big-number">₹{amount}</div>
          <div style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.9)' }}>
            Today, 17 Nov • 6:00 PM
          </div>
        </div>

        {/* Customer Balance Info */}
        <div className="card" style={{ padding: '14px 16px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>Current khata balance</span>
            <span style={{ fontSize: '14px', fontWeight: 800, color: '#bd3939' }}>₹1,250</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>Promise recorded</span>
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-ink)' }}>16 Nov, 7:20 PM</span>
          </div>
        </div>

        {/* Audio Transcript Quote */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-lg)',
          padding: '14px 16px',
          marginBottom: '16px'
        }}>
          <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '8px' }}>
            {quote}
          </p>
          <span className="pill-badge green" style={{ fontSize: '10px' }}>
            Time confirmed by you
          </span>
        </div>

        {/* Gentle Nudge Card */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-xl)',
          padding: '16px',
          marginBottom: '16px'
        }}>
          <h4 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-brand)', marginBottom: '4px' }}>
            A gentle nudge, not a surprise.
          </h4>
          <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.45, marginBottom: '12px' }}>
            Review the message before sharing. Nothing is sent automatically.
          </p>
          <button
            className="btn-secondary"
            onClick={onPreviewReminder}
            style={{ backgroundColor: '#ffffff', minHeight: '42px', fontSize: '13px' }}
          >
            Preview reminder
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
        <button
          className="btn-secondary"
          onClick={onChangePromise}
          style={{ minHeight: '44px', fontSize: '14px' }}
        >
          Change date or time
        </button>
        <button className="btn-primary" onClick={onRecordPayment}>
          Record payment
        </button>
        <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--color-ink-muted)', marginTop: '2px' }}>
          Mark kept only after a payment is recorded.
        </div>
      </div>
    </div>
  );
}
