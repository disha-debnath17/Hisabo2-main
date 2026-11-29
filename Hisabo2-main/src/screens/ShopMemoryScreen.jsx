import React from 'react';
import { Mic, CheckCircle } from 'lucide-react';

export default function ShopMemoryScreen({ onStartListening, onOpenReview, pendingCount = 0 }) {
  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '8px' }}>
          Shop memory
        </h2>

        <h1 className="screen-title" style={{ fontSize: '26px', marginBottom: '6px' }}>
          Say it. Don't forget it.
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '22px' }}>
          Turn your shop notes into a khata entry, a payment promise or a task.
        </p>

        {/* Example Box */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-xl)',
          padding: '18px',
          marginBottom: '32px',
          border: '1px solid #d8e8dc'
        }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-brand)', marginBottom: '6px', letterSpacing: '0.04em' }}>
            EXAMPLE:
          </div>
          <p style={{
            fontSize: '15px',
            color: 'var(--color-ink)',
            lineHeight: 1.5,
            fontWeight: 500,
            marginBottom: '10px'
          }}>
            “Sunita took rice for ₹350. She'll pay ₹500 tomorrow. Remind me to order oil tomorrow morning.”
          </p>
          <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>
            Speak in English, Hindi or mix both.
          </div>
        </div>

        {/* Central Record Button */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <button
            type="button"
            onClick={onStartListening}
            style={{
              width: '84px',
              height: '84px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--color-brand)',
              border: 'none',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(19, 93, 71, 0.3)',
              cursor: 'pointer',
              marginBottom: '14px',
              transition: 'transform 0.15s ease'
            }}
          >
            <Mic size={36} />
          </button>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '2px' }}>
            Tap the mic to start
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>
            You'll review everything before it's saved.
          </div>
        </div>
      </div>

      <div>
        {/* Permission & Trust Notice */}
        <div style={{
          backgroundColor: '#edf5f0',
          borderRadius: 'var(--radius-lg)',
          padding: '14px 16px',
          marginBottom: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--color-brand)', marginBottom: '4px' }}>
            <CheckCircle size={15} />
            <span style={{ fontSize: '13px', fontWeight: 700 }}>You're in control</span>
          </div>
          <p style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
            Allow microphone access when asked. Record only with permission from others.
          </p>
        </div>

        {/* আসল পেন্ডিং কাউন্ট থাকলে তবেই ক্লিক করা যাবে */}
        {pendingCount > 0 ? (
          <button
            type="button"
            onClick={onOpenReview}
            style={{
              width: '100%',
              background: 'none',
              border: 'none',
              color: 'var(--color-brand)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              padding: '6px 0',
              textAlign: 'center'
            }}
          >
            Open AI review centre ({pendingCount} pending) →
          </button>
        ) : (
          <div style={{
            fontSize: '12px',
            color: 'var(--color-ink-muted)',
            textAlign: 'center',
            padding: '6px 0'
          }}>
            No pending reviews right now
          </div>
        )}
      </div>
    </div>
  );
}