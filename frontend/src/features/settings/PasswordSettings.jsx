import { useState } from 'react';
import { changePassword } from '../../api/profile';
import PasswordRequirements from '../../components/password/PasswordRequirements';
import PasswordStrength from '../../components/password/PasswordStrength';
import { meetsAllRequirements } from '../../components/password/passwordRules';
import { LockIcon, ShieldLockIcon } from '../../components/icons';
import SettingsPasswordInput from './SettingsPasswordInput';
import './PasswordSettings.css';

const EMPTY = { currentPassword: '', password: '', passwordConfirmation: '' };

export default function PasswordSettings() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const setField = (field) => (event) => setValues((current) => ({ ...current, [field]: event.target.value }));

  function reset() {
    setValues(EMPTY);
    setErrors({});
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setFormError('');

    // Quick client-side checks; the backend validates again
    const clientErrors = {};
    if (!values.currentPassword) clientErrors.current_password = ['Enter your current password.'];
    if (!meetsAllRequirements(values.password)) clientErrors.password = ['The new password does not meet the requirements.'];
    else if (values.password !== values.passwordConfirmation) clientErrors.password_confirmation = ['The passwords do not match.'];

    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSaving(true);
    try {
      const response = await changePassword(values);
      setValues(EMPTY);
      setMessage(response?.message ?? 'Your password has been changed.');
    } catch (error) {
      if (error.status === 422) {
        setErrors(error.data?.errors ?? {});
      } else if (error.status === 429) {
        setFormError('Too many attempts. Please wait a minute and try again.');
      } else {
        setFormError('Could not change your password. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="settings-page password-settings" onSubmit={handleSubmit} noValidate>
      <div className="settings-page__header">
        <LockIcon />
        <div>
          <h3>Password</h3>
          <p>Change your account password to keep your account secure.</p>
        </div>
      </div>

      <div className="password-settings__layout">
        <div className="password-settings__card">
          <SettingsPasswordInput
            id="current-password"
            label="Current password"
            placeholder="Enter your current password"
            autoComplete="current-password"
            value={values.currentPassword}
            onChange={setField('currentPassword')}
            error={errors.current_password?.[0]}
          />
          <SettingsPasswordInput
            id="new-password"
            label="New password"
            placeholder="Enter a new password"
            autoComplete="new-password"
            value={values.password}
            onChange={setField('password')}
            error={errors.password?.[0]}
            aria-describedby="new-password-requirements"
          />
          <SettingsPasswordInput
            id="confirm-password"
            label="Confirm new password"
            placeholder="Confirm your new password"
            autoComplete="new-password"
            value={values.passwordConfirmation}
            onChange={setField('passwordConfirmation')}
            error={errors.password_confirmation?.[0]}
          />

          <PasswordStrength value={values.password} />
          <PasswordRequirements value={values.password} id="new-password-requirements" />
        </div>

        <ShieldLockIcon className="password-settings__art" aria-hidden="true" />
      </div>

      {message && <p className="status-message" role="status">{message}</p>}
      {formError && <p className="error-message" role="alert">{formError}</p>}

      <div className="settings-actions">
        <button type="button" className="btn password-settings__cancel" onClick={reset}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          <LockIcon /> {saving ? 'Saving…' : 'Change password'}
        </button>
      </div>
    </form>
  );
}
