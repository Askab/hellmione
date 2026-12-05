import { Link } from 'react-router';
import { ArrowLeftIcon } from '../../components/icons';

export default function BackToLoginLink({ children = 'Back to login' }) {
  return (
    <Link to="/login" className="auth-back">
      <ArrowLeftIcon />
      <span>{children}</span>
    </Link>
  );
}
