import React from 'react';
import ElectricLogo from './ElectricLogo';
import { translations } from '../data/translations';

const LOGO_SRC = encodeURI('/image 2.svg');

export default function LoadingScreen({ lang = 'en' }) {
  const t = translations[lang] || translations.en;

  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-stage">
        <ElectricLogo
          src={LOGO_SRC}
          color="#ecc7ff"
          glowColor="#ad6dff"
          scale={0.7}
          strands={4}
          bend={0.6}
          crackle={1.5}
          arcs={1}
          speed={2.5}
          interactive
          intensity={1}
          glow={1}
          thickness={1.5}
          flicker={0.6}
          fill={0}
          cursorIntensity={0.75}
          cursorRadius={100}
        />
        <img className="loading-fallback" src={LOGO_SRC} alt="" aria-hidden="true" />
      </div>
      <div className="loading-brand">{t.appName || 'Hisaab Kitaab'}</div>
      <div className="loading-text">{t.loadingCustomer || 'Loading…'}</div>
    </div>
  );
}