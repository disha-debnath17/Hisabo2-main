import React from 'react';
import { Check } from 'lucide-react';

export default function MemorySavedScreen({ onViewPromises, onRecordAnother }) {
  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <span className="header-title" style={{ width: '100%', textAlign: 'center' }}>
            Memory saved
          </span>
        </div>

        {/* Top Check Circle */}
        <div style={{ textAlign: 'center', margin: '8px 0 16px 0' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#edf5f0',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--color-brand)'
          }}>
            <Check size={24} strokeWidth={2.8} />
          </div>
        </div>

        {/* Green Hero Confirmation Card */}
        <div className="card hero-green" style={{ marginBottom: '16px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 800, lineHeight: 1.3, marginBottom: '6px' }}>
            One conversation.<br />Three things remembered.
          </h2>
          <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.85)' }}>
            Checked by you. Saved to your shop.
          </p>
        </div>

        {/* Detailed Items Saved List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div className="card" style={{ padding: '14px 16px', marginBottom: 0 }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '2px' }}>
              Udhaar added • ₹350
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginBottom: '2px' }}>
              Sunita Shah • rice
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-brand)', fontWeight: 600 }}>
              Updated balance: ₹1,150
            </div>
          </div>

          <div className="card" style={{ padding: '14px 16px', marginBottom: 0 }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '2px' }}>
              Payment promise • ₹500
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginBottom: '2px' }}>
              Sunita Shah • Wed, 18 Nov
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
              6:00 PM • not a payment received
            </div>
          </div>

          <div className="card" style={{ padding: '14px 16px', marginBottom: 0 }}>
            <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '2px' }}>
              Shop task created
            </div>
            <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginBottom: '2px' }}>
              Order cooking oil
            </div>
            <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)' }}>
              Wed, 18 Nov • 9:00 AM
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px' }}>
        <button className="btn-primary" onClick={onViewPromises}>
          View promises
        </button>
        <button className="btn-secondary" onClick={onRecordAnother}>
          Record another memory
        </button>
      </div>
    </div>
  );
}
