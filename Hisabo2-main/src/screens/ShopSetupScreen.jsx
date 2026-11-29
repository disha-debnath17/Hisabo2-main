import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';

export default function ShopSetupScreen({ onBack, onComplete, initialShop = {} }) {
  const [name, setName] = useState(initialShop.ownerName || 'Vijay Sharma');
  const [shopName, setShopName] = useState(initialShop.shopName || 'Sharma Kirana Store');
  const [mobile, setMobile] = useState(initialShop.mobile || '+91 98765 43210');
  const [agreed, setAgreed] = useState(true);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!agreed) return;
    onComplete({ ownerName: name, shopName, mobile });
  };

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <div className="header-bar">
          <button className="icon-btn" onClick={onBack} aria-label="Go back">
            <ArrowLeft size={22} />
          </button>
          <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-ink)' }}>
            Your shop
          </span>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <span className="pill-badge step" style={{ fontSize: '10px', padding: '4px 10px' }}>
            SETUP • 1 OF 1
          </span>
        </div>

        <h1 className="screen-title" style={{ fontSize: '24px', marginBottom: '6px' }}>
          Let's make it yours.
        </h1>
        <p className="screen-subtitle" style={{ marginBottom: '22px' }}>
          A few details, then you're ready to start.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="input-card">
            <div className="input-sub">Your name *</div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vijay Sharma"
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">Shop name *</div>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. Sharma Kirana Store"
              required
            />
          </div>

          <div className="input-card">
            <div className="input-sub">Mobile number • optional</div>
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>

          {/* Privacy & Trust Box */}
          <div style={{
            backgroundColor: '#edf5f0',
            borderRadius: 'var(--radius-lg)',
            padding: '16px',
            marginTop: '20px',
            marginBottom: '16px'
          }}>
            <h4 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-brand)', marginBottom: '4px' }}>
              Your khata stays yours.
            </h4>
            <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', lineHeight: 1.45 }}>
              Only record conversations with permission. Nothing is added until you review and save.
            </p>
          </div>

          {/* Agreement Checkbox */}
          <div
            onClick={() => setAgreed(!agreed)}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              cursor: 'pointer',
              marginBottom: '20px'
            }}
          >
            <div style={{
              width: '18px',
              height: '18px',
              borderRadius: '4px',
              backgroundColor: agreed ? '#573ec4' : '#ffffff',
              border: agreed ? 'none' : '1.5px solid #bbb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: '2px',
              flexShrink: 0
            }}>
              {agreed && <Check size={14} color="#ffffff" strokeWidth={3} />}
            </div>
            <span style={{ fontSize: '11px', color: 'var(--color-ink-muted)', lineHeight: 1.4 }}>
              By continuing, you agree to the Terms of use and Privacy policy.
            </span>
          </div>
        </form>
      </div>

      <div style={{ marginTop: '16px' }}>
        <button
          className="btn-primary"
          onClick={handleSubmit}
          disabled={!agreed}
          style={{ opacity: agreed ? 1 : 0.6 }}
        >
          Open my shop
        </button>
      </div>
    </div>
  );
}
