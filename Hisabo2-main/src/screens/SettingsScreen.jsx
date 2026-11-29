import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function SettingsScreen({ shop, onBack, onChangeLanguage }) {
  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack}>
            <ArrowLeft size={22} />
          </button>
          <span className="header-title">Shop & settings</span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '2px' }}>
          {shop.shopName || 'Sharma Kirana Store'}
        </h1>
        <div style={{ fontSize: '13px', color: 'var(--color-ink-muted)', marginBottom: '20px' }}>
          {shop.ownerName || 'Vijay Sharma'} • {shop.mobile || '+91 98765 43210'}
        </div>

        {/* Section: APP LANGUAGE */}
        <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-ink-muted)', letterSpacing: '0.04em' }}>
              APP LANGUAGE
            </span>
            <button className="btn-link" onClick={onChangeLanguage} style={{ fontSize: '12px' }}>
              Change →
            </button>
          </div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '2px' }}>
            English
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-ink-muted)' }}>
            Hindi • Bengali • English
          </div>
        </div>

        {/* Section: Voice & Privacy */}
        <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '10px' }}>
            Voice & privacy
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Microphone</span>
            <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>While recording</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '10px' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Voice language</span>
            <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>Auto-detect</span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
            Review AI suggestions before saving. Record other people only with their permission.
          </div>
        </div>

        {/* Section: Your Records & Sync */}
        <div className="card" style={{ padding: '16px', marginBottom: '14px' }}>
          <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '10px' }}>
            Your records
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Sync status</span>
            <span style={{ fontWeight: 700, color: 'var(--color-brand)' }}>Up to date</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '10px' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Last synced</span>
            <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>Today, 9:41 AM</span>
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
            Offline entries stay on this device until your connection returns.
          </div>
        </div>

        {/* Help & Links */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '0 4px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Need a hand?</span>
            <span style={{ color: 'var(--color-brand)', fontWeight: 600, cursor: 'pointer' }}>Get help →</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
            <span style={{ color: 'var(--color-ink-muted)' }}>Terms & privacy</span>
            <span style={{ color: 'var(--color-brand)', fontWeight: 600, cursor: 'pointer' }}>View →</span>
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
          Hisabo • version 1.0<br />
          Your shop's memory. Beyond the khata.
        </div>
      </div>

      <div style={{ marginTop: '20px' }}>
        <button className="btn-secondary" onClick={onBack}>
          Back to home
        </button>
      </div>
    </div>
  );
}
