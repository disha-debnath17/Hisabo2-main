import React from 'react';
import { BookOpen } from 'lucide-react';
import { translations } from '../data/translations';

export default function WelcomeScreen({ selectedLang, onSelectLang, onContinue }) {
  const t = translations[selectedLang] || translations.en;
  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'Hindi' },
    { code: 'bn', name: 'Bengali' },
  ];

  return (
    <div className="screen-content" style={{ justifyContent: 'space-between' }}>
      <div>
        <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '20px' }}>
          {t.appName}
        </h2>

        {/* Hero Green Feature Card */}
        <div style={{
          backgroundColor: 'var(--color-brand)',
          borderRadius: 'var(--radius-xl)',
          padding: '24px 20px',
          color: '#ffffff',
          marginBottom: '28px'
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-md)',
            border: '1.5px solid rgba(255,255,255,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px'
          }}>
            <BookOpen size={20} color="#ffffff" />
          </div>

          <h1 style={{
            fontSize: '26px',
            fontWeight: 800,
            lineHeight: 1.25,
            letterSpacing: '-0.02em',
            marginBottom: '16px'
          }}>
            {t.tagline}
          </h1>

          <p style={{
            fontSize: '14px',
            lineHeight: 1.5,
            color: 'rgba(255, 255, 255, 0.9)',
            fontWeight: 400
          }}>
            {t.welcomeSub}
          </p>
        </div>

        {/* Language Selection Header */}
        <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--color-ink)', marginBottom: '4px' }}>
          {t.chooseLang}
        </h3>
        <p style={{ fontSize: '13px', color: 'var(--color-ink-muted)', marginBottom: '16px' }}>
          {t.chooseLangSub}
        </p>

        {/* Language Options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {languages.map((lang) => {
            const isSelected = selectedLang === lang.code;
            return (
              <div
                key={lang.code}
                onClick={() => onSelectLang(lang.code)}
                className={`selectable-card ${isSelected ? 'selected' : ''}`}
                style={{
                  background: isSelected ? '#edf5f0' : 'var(--color-card)',
                  borderColor: isSelected ? 'var(--color-brand)' : 'var(--color-border)',
                }}
              >
                <span className="title" style={{ fontWeight: isSelected ? 700 : 500 }}>
                  {lang.name}
                </span>
                <span className={isSelected ? 'status-tag' : 'sub-tag'}>
                  {isSelected ? t.selected : lang.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ marginTop: '24px', textAlign: 'center' }}>
        <button className="btn-primary" onClick={onContinue}>
          {t.continueBtn}
        </button>
        <p style={{ fontSize: '12px', color: 'var(--color-ink-muted)', marginTop: '10px' }}>
          {t.changeAnytime}
        </p>
      </div>
    </div>
  );
}
