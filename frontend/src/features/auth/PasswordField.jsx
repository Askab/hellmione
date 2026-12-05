import { useState } from 'react';
import { EyeIcon, EyeOffIcon, LockIcon } from '../../components/icons';
import TextField from './TextField';

export default function PasswordField(props) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      icon={LockIcon}
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className="field__toggle"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}
