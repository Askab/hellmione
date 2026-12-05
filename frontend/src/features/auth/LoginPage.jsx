import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import { useAuthConfig } from '../../auth/useAuthConfig';
import { LoginIcon, MailIcon } from '../../components/icons';
import AuthLayout from './AuthLayout';
import PasswordField from './PasswordField';
import TextField from './TextField';
import { firstError, getFormErrors } from './formErrors';
import './LoginPage.css';

export default function LoginPage() {
  const { login } = useAuth();
  const { registrationEnabled } = useAuthConfig();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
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
      // On success AuthProvider sets the user and the router leaves this page.
    } catch (error) {
      const { fieldErrors, formError: message } = getFormErrors(error);
      setErrors(fieldErrors);
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          id="email"
          label="Email address"
          icon={MailIcon}
          type="email"
          autoComplete="email"
          placeholder="Enter a valid email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={firstError(errors, 'email')}
          required
        />

        <PasswordField
          id="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={firstError(errors, 'password')}
          required
        />

        <div className="login-row">
          <label className="checkbox">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
        </div>

        {formError && (
          <p className="form-error" role="alert">{formError}</p>
        )}

        <button type="submit" className="auth-button" disabled={submitting}>
          <LoginIcon />
          <span>{submitting ? 'Logging in…' : 'Login'}</span>
        </button>

        {registrationEnabled && (
          <p className="auth-switch">
            Don&apos;t have an account? <Link to="/register">Register</Link>
          </p>
        )}
      </form>
    </AuthLayout>
  );
}
