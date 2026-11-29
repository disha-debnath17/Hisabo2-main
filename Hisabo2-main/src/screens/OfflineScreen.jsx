import React from 'react';
import { ArrowLeft, WifiOff } from 'lucide-react';

export default function OfflineScreen({ onBack, onRetrySync }) {
  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Connection interrupted</span>
        </div>

        <div style={{ marginBottom: '12px' }}>
          <span className="pill-badge amber" style={{ fontSize: '10px' }}>
            OFFLINE
          </span>
        </div>

        {/* Saved Here Box */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-xl)',
          padding: '18px 20px',
          marginBottom: '16px',
          border: '1px solid #d4e4d9'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            color: 'var(--color-brand)',
            marginBottom: '8px'
          }}>
            <WifiOff size={28} />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-brand)', marginBottom: '4px' }}>
            Saved here.<br />Waiting to sync.
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
            You can keep using your khata. This payment is safe on this phone.
          </p>
        </div>

        {/* 1 Entry Waiting Card */}
        <div style={{ marginBottom: '8px' }}>
          <span className="pill-badge amber" style={{ fontSize: '10px' }}>
            1 ENTRY WAITING
          </span>
        </div>

        <div className="card" style={{ padding: '16px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '10px' }}>
            Ramesh Patel • ₹500
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Payment method</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>Cash</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Saved on this phone</span>
              <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>Today, 9:41 AM</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-ink-muted)' }}>Local balance</span>
              <span style={{ fontWeight: 700, color: '#bd3939' }}>₹750</span>
            </div>
          </div>

          <div style={{ fontSize: '10px', color: 'var(--color-ink-muted)', borderTop: '1px dashed var(--color-border)', paddingTop: '8px' }}>
            Receipt HK-1711-024
          </div>
        </div>

        {/* Reassurance text */}
        <div style={{ padding: '0 4px', fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.5 }}>
          <strong style={{ color: 'var(--color-ink)', display: 'block', marginBottom: '4px' }}>
            No need to enter it again.
          </strong>
          Retrying sync sends the same entry. It won't add another ₹500 payment. Check mobile data or Wi-Fi, then try again. Until synced, the entry is only on this device.
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
        <button className="btn-primary" onClick={onRetrySync}>
          Retry sync
        </button>
        <button className="btn-secondary" onClick={onBack}>
          Keep using khata
        </button>
      </div>
    </div>
  );
}
