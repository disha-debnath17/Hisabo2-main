import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, LoaderCircle, Store, UserRoundCheck } from 'lucide-react';
import { translations } from '../data/translations';

const languageOptions = [
  { id: 'en', label: 'English' },
  { id: 'bn', label: 'বাংলা' },
  { id: 'hi', label: 'हिन्दी' }
];

const localizeAuthError = (error, text) => {
  const status = typeof error === 'object' && error ? error.status : undefined;
  const normalized = String(typeof error === 'string' ? error : error?.message || '').toLowerCase();
  if (status === 401 || normalized.includes('incorrect')) return text.accountInvalidCredentials;
  if (status === 409 || normalized.includes('already registered')) return text.accountAlreadyExists;
  if (status === 404) return text.accountApiUnavailable;
  if (status === 503) return text.accountDbUnavailable;
  if (status >= 500) return text.accountServerError;
  if (!status && /failed to fetch|networkerror|load failed/.test(normalized)) {
    return text.accountNetworkError;
  }
  if (normalized.includes('phone')) return text.accountPhoneInvalid;
  if (normalized.includes('email')) return text.accountEmailInvalid;
  if (normalized.includes('name is required')) return text.accountNameRequired;
  if (normalized.includes('shop name')) return text.accountShopNameRequired;
  if (normalized.includes('password must')) return text.accountPasswordLength;
  return text.accountAuthError;
};

export default function LoginScreen({
  lang = 'en',
  initialError = '',
  onLanguageChange,
  onLogin,
  onRegister,
  onForgotPassword
}) {
  const t = translations[lang] || translations.en;
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (initialError) setError(localizeAuthError(initialError, t));
  }, [initialError, t]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (mode === 'register' && password !== confirmPassword) {
      setError(t.accountPasswordMismatch);
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError(t.accountPasswordLength);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await onLogin({ phone, password });
      } else {
        await onRegister({ name, phone, email, shopName, password, language: lang });
      }
    } catch (submitError) {
      setError(localizeAuthError(submitError, t));
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode((currentMode) => currentMode === 'login' ? 'register' : 'login');
    setPasswordVisible(false);
    setConfirmPasswordVisible(false);
    setError('');
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-form-panel">
          <div className="auth-language-switch" role="group" aria-label={t.accountLanguage}>
            {languageOptions.map((option) => (
              <button
                key={option.id}
                className="auth-language-button"
                type="button"
                onClick={() => onLanguageChange(option.id)}
                aria-pressed={lang === option.id}
              >
                {option.label}
              </button>
            ))}
          </div>

          <header className="auth-header">
            <div className="auth-mobile-brand">
              <span className="auth-brand-icon"><Store size={21} strokeWidth={2.2} /></span>
              <span>{t.appName}</span>
            </div>
            <h1>{mode === 'login' ? t.accountLoginTitle : t.accountRegisterTitle}</h1>
            <p>{mode === 'login' ? t.accountLoginSubtitle : t.accountRegisterSubtitle}</p>
          </header>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <label className="auth-field">
                  <span>{t.accountName}</span>
                  <input
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                  />
                </label>
                <label className="auth-field">
                  <span>{t.accountEmail}</span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </label>
                <label className="auth-field">
                  <span>{t.accountShopName}</span>
                  <input
                    type="text"
                    autoComplete="organization"
                    value={shopName}
                    onChange={(event) => setShopName(event.target.value)}
                    required
                  />
                </label>
              </>
            )}

            <label className="auth-field">
              <span>{t.accountPhone}</span>
              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
            </label>

            <div className="auth-field">
              <label htmlFor="auth-password">{t.accountPassword}</label>
              <div className="auth-password-input">
                <input
                  id="auth-password"
                  type={passwordVisible ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                />
                <button
                  className="auth-password-toggle"
                  type="button"
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                  aria-pressed={passwordVisible}
                >
                  {passwordVisible
                    ? <EyeOff size={17} aria-hidden="true" />
                    : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div className="auth-field">
                <label htmlFor="auth-confirm-password">{t.accountConfirmPassword}</label>
                <div className="auth-password-input">
                  <input
                    id="auth-confirm-password"
                    type={confirmPasswordVisible ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    minLength={8}
                    required
                  />
                  <button
                    className="auth-password-toggle"
                    type="button"
                    onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                    aria-label={confirmPasswordVisible ? 'Hide password' : 'Show password'}
                    aria-pressed={confirmPasswordVisible}
                  >
                    {confirmPasswordVisible
                      ? <EyeOff size={17} aria-hidden="true" />
                      : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="auth-error" id="auth-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                {error}
              </p>
            )}

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting
                ? <LoaderCircle className="auth-spinner" size={19} aria-hidden="true" />
                : <UserRoundCheck size={19} aria-hidden="true" />}
              <span>{submitting ? t.accountSubmitting : mode === 'login' ? t.accountSignIn : t.accountCreate}</span>
              {!submitting && <ArrowRight className="auth-submit-arrow" size={18} aria-hidden="true" />}
            </button>
          </form>

          {mode === 'login' && onForgotPassword && (
            <p style={{ textAlign: 'center', marginTop: '0px', marginBottom: '4px' }}>
              <button
                type="button"
                onClick={onForgotPassword}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#135d47',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: 0
                }}
              >
                {t.forgotPasswordLink || 'Forgot password?'}
              </button>
            </p>
          )}

          <p className="auth-switch">
            <span>{mode === 'login' ? t.accountNoAccount : t.accountHaveAccount}</span>
            <button className="auth-switch-button" type="button" onClick={switchMode}>
              {mode === 'login' ? t.accountSwitchToRegister : t.accountSwitchToLogin}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
