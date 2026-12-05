import { CheckCircleIcon, CircleIcon, InfoIcon } from '../icons';
import { checkRequirements } from './passwordRules';
import './PasswordRequirements.css';

export default function PasswordRequirements({ value, id }) {
  const requirements = checkRequirements(value);

  return (
    <div className="password-requirements" id={id}>
      <p className="password-requirements__title">
        <InfoIcon />
        Password requirements:
      </p>
      <ul>
        {requirements.map((requirement) => (
          <li
            key={requirement.id}
            className={requirement.met ? 'is-met' : undefined}
          >
            {requirement.met ? <CheckCircleIcon /> : <CircleIcon />}
            <span>{requirement.label}</span>
            <span className="sr-only">{requirement.met ? '(met)' : '(not met)'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
