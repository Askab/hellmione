import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { resetPassword } from '../../api/auth';
import { KeyIcon, MailIcon } from '../../components/icons';
import AuthLayout from './AuthLayout';
import BackToLoginLink from './BackToLoginLink';
import PasswordField from './PasswordField';
import TextField from './TextField';
import PasswordRequirements from '../../components/password/PasswordRequirements';
import { firstError, getFormErrors } from './formErrors';

// Opened from the password reset email: /reset-password?token=…&email=…
export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      const response = await resetPassword({ token, email, password, passwordConfirmation });
      setSuccessMessage(response?.message ?? 'Your password has been reset.');
    } catch (error) {
      const { fieldErrors, formError: message } = getFormErrors(error);
      setErrors(fieldErrors);
      // A missing/invalid token comes back as a validation error without its own field
      setFormError(message || firstError(fieldErrors, 'token') || '');
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout>
        <div className="auth-heading">
          <h2 className="auth-title">Invalid reset link</h2>
          <p className="auth-subtitle">
            This password reset link is incomplete. Please request a new one.
          </p>
        </div>
        <Link to="/forgot-password" className="auth-button auth-button--block">
          Request a new link
        </Link>
        <BackToLoginLink />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="auth-heading">
        <h2 className="auth-title">Reset your password</h2>
        <p className="auth-subtitle">Choose a new password for your account.</p>
      </div>

      {successMessage ? (
        <>
          <p className="form-success" role="status">{successMessage}</p>
          <BackToLoginLink>Go to login</BackToLoginLink>
        </>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <TextField
            id="email"
            label="Email address"
            icon={MailIcon}
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={firstError(errors, 'email')}
            required
          />

          <PasswordField
            id="password"
            label="New password"
            autoComplete="new-password"
            placeholder="Choose a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={firstError(errors, 'password')}
            required
          />

          {password && <PasswordRequirements value={password} />}

          <PasswordField
            id="password-confirmation"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Repeat the new password"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            required
          />

          {formError && (
            <p className="form-error" role="alert">{formError}</p>
          )}

          <button
            type="submit"
            className="auth-button auth-button--block"
            disabled={submitting}
          >
            <KeyIcon />
            <span>{submitting ? 'Saving…' : 'Reset password'}</span>
          </button>

          <BackToLoginLink />
        </form>
      )}
    </AuthLayout>
  );
}
