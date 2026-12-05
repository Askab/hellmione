import { useState } from 'react';
import { Link } from 'react-router';
import { register } from '../../api/auth';
import { useAuthConfig } from '../../auth/useAuthConfig';
import { MailIcon, UserIcon, UserPlusIcon } from '../../components/icons';
import AuthLayout from './AuthLayout';
import BackToLoginLink from './BackToLoginLink';
import PasswordField from './PasswordField';
import TextField from './TextField';
import PasswordRequirements from '../../components/password/PasswordRequirements';
import { firstError, getFormErrors } from './formErrors';

export default function RegisterPage() {
  const { registrationEnabled } = useAuthConfig();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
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
      const response = await register({ name, email, password, passwordConfirmation });
      setSuccessMessage(
        response?.message ?? 'Registration successful. Please check your email.',
      );
    } catch (error) {
      const { fieldErrors, formError: message } = getFormErrors(error);
      setErrors(fieldErrors);
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  }

  // Wait for the config so the form doesn't flash when registration is off
  if (registrationEnabled === null) {
    return <AuthLayout />;
  }

  return (
    <AuthLayout>
      <div className="auth-heading">
        <h2 className="auth-title">Create an account</h2>
        {!registrationEnabled && (
          <p className="auth-subtitle">Registration is currently disabled.</p>
        )}
      </div>

      {!registrationEnabled ? (
        <BackToLoginLink />
      ) : successMessage ? (
        <>
          <p className="form-success" role="status">{successMessage}</p>
          <BackToLoginLink>Go to login</BackToLoginLink>
        </>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <TextField
            id="name"
            label="Name"
            icon={UserIcon}
            type="text"
            autoComplete="name"
            placeholder="Enter your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={firstError(errors, 'name')}
            required
          />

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
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Repeat the password"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            required
          />

          {formError && (
            <p className="form-error" role="alert">{formError}</p>
          )}

          <button type="submit" className="auth-button" disabled={submitting}>
            <UserPlusIcon />
            <span>{submitting ? 'Registering…' : 'Register'}</span>
          </button>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
