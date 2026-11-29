import React from 'react';
import { Wifi, Battery } from 'lucide-react';

export default function StatusBar({ dark = false, title = null }) {
  return (
    <div className={`status-bar ${dark ? 'dark-bg' : ''}`}>
      <span style={{ letterSpacing: '-0.02em', fontWeight: 600 }}>9:41</span>
      <div className="status-bar-icons">
        <span style={{ fontSize: '11px', marginRight: '2px' }}>●</span>
        <span style={{ fontSize: '11px', fontWeight: 700 }}>92%</span>
      </div>
    </div>
  );
}
