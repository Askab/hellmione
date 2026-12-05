import { passwordStrength, STRENGTH_LABELS } from './passwordRules';
import './PasswordRequirements.css';

const SEGMENTS = 5;

export default function PasswordStrength({ value }) {
  const strength = passwordStrength(value);
  const label = value ? STRENGTH_LABELS[strength] : '—';

  return (
    <div className="password-strength">
      <span className="password-strength__label" id="password-strength-label">Password strength:</span>
      <div
        className="password-strength__bar"
        role="meter"
        aria-labelledby="password-strength-label"
        aria-valuemin={0}
        aria-valuemax={SEGMENTS}
        aria-valuenow={strength}
        aria-valuetext={label}
      >
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={`password-strength__segment password-strength__segment--${index + 1}${
              index < strength ? ' is-active' : ''
            }`}
          />
        ))}
      </div>
      <span className={`password-strength__badge password-strength__badge--${strength}`}>{label}</span>
    </div>
  );
}
