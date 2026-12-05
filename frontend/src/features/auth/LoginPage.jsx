import { useState } from 'react';
import { useAuth } from '../../auth/useAuth';
import {
  EyeIcon,
  EyeOffIcon,
  LayersIcon,
  LockIcon,
  LoginIcon,
  LogoIcon,
  MailIcon,
} from '../../components/icons';
import wandUrl from '../../assets/wand.png';
import './LoginPage.css';

export default function LoginPage() {
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      await login(email, password, remember);
      // On success AuthProvider sets the user and App leaves this page.
    } catch (error) {
      if (error.status === 422) {
        setErrors(error.data?.errors ?? {});
      } else if (error.status === 429) {
        setFormError('Too many login attempts. Please wait a minute and try again.');
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <main className="login-main">
        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <h1 className="login-brand">
            <LogoIcon className="login-brand__logo" />
            <span>Hellmione</span>
          </h1>

          <img src={wandUrl} alt="" className="login-wand" />

          <div className="field">
            <div className={`field__control${errors.email ? ' field__control--error' : ''}`}>
              <MailIcon className="field__icon" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter a valid email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                required
              />
            </div>
            <label htmlFor="email" className="field__label">Email address</label>
            {errors.email && (
              <p id="email-error" className="field__error">{errors.email[0]}</p>
            )}
          </div>

          <div className="field">
            <div className={`field__control${errors.password ? ' field__control--error' : ''}`}>
              <LockIcon className="field__icon" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                required
              />
              <button
                type="button"
                className="field__toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            <label htmlFor="password" className="field__label">Password</label>
            {errors.password && (
              <p id="password-error" className="field__error">{errors.password[0]}</p>
            )}
          </div>

          <div className="login-row">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <a href="/forgot-password" className="login-link">Forgot password?</a>
          </div>

          {formError && (
            <p className="form-error" role="alert">{formError}</p>
          )}

          <button type="submit" className="login-button" disabled={submitting}>
            <LoginIcon />
            <span>{submitting ? 'Logging in…' : 'Login'}</span>
          </button>

          <p className="login-register">
            Don&apos;t have an account? <a href="/register">Register</a>
          </p>
        </form>
      </main>

      <footer className="login-footer">
        <span>Copyright © {new Date().getFullYear()}. All rights reserved.</span>
        <span className="login-footer__powered">
          <LayersIcon />
          Powered by ELDER MIC
        </span>
      </footer>
    </div>
  );
}
