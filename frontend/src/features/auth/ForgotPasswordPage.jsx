import { useState } from 'react';
import { forgotPassword } from '../../api/auth';
import { MailIcon, SendIcon } from '../../components/icons';
import AuthLayout from './AuthLayout';
import BackToLoginLink from './BackToLoginLink';
import TextField from './TextField';
import { firstError, getFormErrors } from './formErrors';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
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
      const response = await forgotPassword(email);
      setSuccessMessage(response?.message ?? 'Check your inbox for the reset link.');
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
      <div className="auth-heading">
        <h2 className="auth-title">Forgot your password?</h2>
        <p className="auth-subtitle">
          No worries! Enter your email address and we&apos;ll send you a link to reset
          your password.
        </p>
      </div>

      {successMessage ? (
        <p className="form-success" role="status">{successMessage}</p>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <TextField
            id="email"
            label="Email address"
            hideLabel
            icon={MailIcon}
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={firstError(errors, 'email')}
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
            <SendIcon />
            <span>{submitting ? 'Sending…' : 'Send reset link'}</span>
          </button>
        </form>
      )}

      <div className="auth-divider">or</div>

      <BackToLoginLink />
    </AuthLayout>
  );
}
