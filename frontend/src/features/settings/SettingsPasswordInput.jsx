import { useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon } from '../../components/icons';

// Password input of the settings page: label with lock icon above, lock box, show/hide toggle.
export default function SettingsPasswordInput({ id, label, error, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className="settings-password">
      <label htmlFor={id} className="settings-password__label">
        <LockIcon size={22} />
        {label}
      </label>
      <div className={`settings-password__control${error ? ' is-invalid' : ''}`}>
        <span className="settings-password__lock" aria-hidden="true">
          <LockIcon size={20} />
        </span>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : inputProps['aria-describedby']}
          {...inputProps}
        />
        <button
          type="button"
          className="icon-button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
      {error && <p className="field-error" id={errorId}>{error}</p>}
    </div>
  );
}
