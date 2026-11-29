import React, { useState, useEffect } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle, Eye, EyeOff, KeyRound, LoaderCircle, Mail, Store } from 'lucide-react';
import { translations } from '../data/translations';
import { api } from '../services/api';

/**
 * ForgotPasswordScreen
 *
 * Props:
 *   lang           – 'en' | 'hi' | 'bn'
 *   initialToken   – reset token pre-filled from URL ?resetToken=...
 *   onBack         – () => void  (back to login)
 *   onLanguageChange – (lang) => void
 */
export default function ForgotPasswordScreen({ lang = 'en', initialToken = '', onBack, onLanguageChange }) {
  const t = translations[lang] || translations.en;

  // step: 'request' → user enters email
  //       'sent'    → email dispatched, show confirmation
  //       'reset'   → user entered token + new password
  //       'done'    → password updated
  const [step, setStep] = useState(initialToken ? 'reset' : 'request');

  const [email, setEmail] = useState('');
  const [token, setToken] = useState(initialToken || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // If the user arrives with a reset token in the URL, land directly on reset step
  useEffect(() => {
    if (initialToken) {
      setToken(initialToken);
      setStep('reset');
    }
  }, [initialToken]);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError(t.forgotPasswordEmailRequired || 'Enter your registered email address.');
      return;
    }
    setSubmitting(true);
    try {
      await api.forgotPassword(email.trim());
      setStep('sent');
    } catch (err) {
      setError(err.message || t.forgotPasswordError || 'Could not send reset email. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (!token.trim()) {
      setError(t.forgotPasswordTokenRequired || 'Enter the reset code from the email.');
      return;
    }
    if (password.length < 8) {
      setError(t.accountPasswordLength || 'Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError(t.accountPasswordMismatch || 'Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.resetPassword(token.trim(), password);
      setStep('done');
    } catch (err) {
      setError(err.message || t.forgotPasswordResetError || 'Could not reset password. The link may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  const languageOptions = [
    { id: 'en', label: 'English' },
    { id: 'bn', label: 'বাংলা' },
    { id: 'hi', label: 'हिन्दी' }
  ];

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-form-panel">

          {/* Language switcher */}
          <div className="auth-language-switch" role="group" aria-label={t.accountLanguage}>
            {languageOptions.map((opt) => (
              <button
                key={opt.id}
                className="auth-language-button"
                type="button"
                onClick={() => onLanguageChange && onLanguageChange(opt.id)}
                aria-pressed={lang === opt.id}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Header */}
          <header className="auth-header">
            <div className="auth-mobile-brand">
              <span className="auth-brand-icon"><Store size={21} strokeWidth={2.2} /></span>
              <span>{t.appName}</span>
            </div>
            <h1>{t.forgotPasswordTitle || 'Reset your password'}</h1>
            {step === 'request' && (
              <p>{t.forgotPasswordSubtitle || 'Enter your registered email and we\'ll send a reset link.'}</p>
            )}
            {step === 'reset' && (
              <p>{t.forgotPasswordResetSubtitle || 'Enter the code from your email and choose a new password.'}</p>
            )}
          </header>

          {/* ── STEP: request ─────────────────────────────────────────── */}
          {step === 'request' && (
            <form className="auth-form" onSubmit={handleRequestReset}>
              <label className="auth-field">
                <span>{t.accountEmail || 'Email address *'}</span>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  required
                />
              </label>

              {error && (
                <p className="auth-error" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  {error}
                </p>
              )}

              <button className="auth-submit" type="submit" disabled={submitting}>
                {submitting
                  ? <LoaderCircle className="auth-spinner" size={19} aria-hidden="true" />
                  : <Mail size={19} aria-hidden="true" />}
                <span>
                  {submitting
                    ? (t.accountSubmitting || 'Please wait...')
                    : (t.forgotPasswordSendLink || 'Send reset link')}
                </span>
              </button>

              <p className="auth-switch">
                <button className="auth-switch-button" type="button" onClick={onBack}>
                  <ArrowLeft size={14} style={{ verticalAlign: 'middle' }} />
                  {' '}{t.forgotPasswordBackToLogin || 'Back to sign in'}
                </button>
              </p>
            </form>
          )}

          {/* ── STEP: sent ────────────────────────────────────────────── */}
          {step === 'sent' && (
            <div className="auth-form" style={{ gap: '16px' }}>
              <div style={{
                background: '#e5efe8',
                borderRadius: '12px',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                textAlign: 'center'
              }}>
                <CheckCircle size={36} color="#135d47" />
                <p style={{ margin: 0, fontWeight: 600, color: '#135d47' }}>
                  {t.forgotPasswordSentTitle || 'Check your inbox'}
                </p>
                <p style={{ margin: 0, fontSize: '14px', color: '#3d6b57' }}>
                  {t.forgotPasswordSentBody
                    ? t.forgotPasswordSentBody(email)
                    : `We've sent a password reset link to ${email}. Open it within 15 minutes.`}
                </p>
              </div>

              <p style={{ fontSize: '13px', color: '#888', textAlign: 'center' }}>
                {t.forgotPasswordNoEmail || "Didn't receive it? Check your spam folder or"}
                {' '}
                <button
                  type="button"
                  onClick={() => { setStep('request'); setError(''); }}
                  style={{ background: 'none', border: 'none', color: '#135d47', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                >
                  {t.forgotPasswordTryAgain || 'try again'}
                </button>.
              </p>

              <p style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  onClick={() => setStep('reset')}
                  style={{ background: 'none', border: 'none', color: '#135d47', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', fontSize: '14px' }}
                >
                  {t.forgotPasswordEnterCodeManually || 'I have the code — enter it here'}
                </button>
              </p>

              <p className="auth-switch" style={{ justifyContent: 'center' }}>
                <button className="auth-switch-button" type="button" onClick={onBack}>
                  <ArrowLeft size={14} style={{ verticalAlign: 'middle' }} />
                  {' '}{t.forgotPasswordBackToLogin || 'Back to sign in'}
                </button>
              </p>
            </div>
          )}

          {/* ── STEP: reset ───────────────────────────────────────────── */}
          {step === 'reset' && (
            <form className="auth-form" onSubmit={handleResetPassword}>

              <label className="auth-field">
                <span>{t.forgotPasswordTokenLabel || 'Reset code (from email)'}</span>
                <input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste the code from the email"
                  autoComplete="off"
                  style={{ fontFamily: 'monospace', letterSpacing: '0.03em' }}
                />
              </label>

              <div className="auth-field">
                <label htmlFor="fp-password">{t.forgotPasswordNewPassword || 'New password *'}</label>
                <div className="auth-password-input">
                  <input
                    id="fp-password"
                    type={passwordVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    className="auth-password-toggle"
                    type="button"
                    onClick={() => setPasswordVisible((v) => !v)}
                    aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                  >
                    {passwordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="fp-confirm">{t.accountConfirmPassword || 'Confirm password *'}</label>
                <div className="auth-password-input">
                  <input
                    id="fp-confirm"
                    type={confirmPasswordVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    className="auth-password-toggle"
                    type="button"
                    onClick={() => setConfirmPasswordVisible((v) => !v)}
                    aria-label={confirmPasswordVisible ? 'Hide password' : 'Show password'}
                  >
                    {confirmPasswordVisible ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="auth-error" role="alert">
                  <AlertCircle size={17} aria-hidden="true" />
                  {error}
                </p>
              )}

              <button className="auth-submit" type="submit" disabled={submitting}>
                {submitting
                  ? <LoaderCircle className="auth-spinner" size={19} aria-hidden="true" />
                  : <KeyRound size={19} aria-hidden="true" />}
                <span>
                  {submitting
                    ? (t.accountSubmitting || 'Please wait...')
                    : (t.forgotPasswordSetNew || 'Set new password')}
                </span>
              </button>

              <p className="auth-switch" style={{ justifyContent: 'center' }}>
                <button className="auth-switch-button" type="button" onClick={onBack}>
                  <ArrowLeft size={14} style={{ verticalAlign: 'middle' }} />
                  {' '}{t.forgotPasswordBackToLogin || 'Back to sign in'}
                </button>
              </p>
            </form>
          )}

          {/* ── STEP: done ────────────────────────────────────────────── */}
          {step === 'done' && (
            <div className="auth-form" style={{ gap: '20px', textAlign: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                <CheckCircle size={48} color="#135d47" />
                <p style={{ fontWeight: 700, fontSize: '18px', color: '#135d47', margin: 0 }}>
                  {t.forgotPasswordDoneTitle || 'Password updated!'}
                </p>
                <p style={{ color: '#555', fontSize: '14px', margin: 0 }}>
                  {t.forgotPasswordDoneBody || 'Your password has been reset. Sign in with your new password.'}
                </p>
              </div>

              <button className="auth-submit" type="button" onClick={onBack}>
                <ArrowLeft size={19} aria-hidden="true" />
                <span>{t.forgotPasswordGoToLogin || 'Go to sign in'}</span>
              </button>
            </div>
          )}

        </div>
      </section>
    </main>
  );
}
