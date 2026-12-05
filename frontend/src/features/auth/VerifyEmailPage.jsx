import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { verifyEmail } from '../../api/auth';
import AuthLayout from './AuthLayout';
import BackToLoginLink from './BackToLoginLink';

// Opened from the verification email: /verify-email/:id/:hash?expires=…&signature=…
export default function VerifyEmailPage() {
  const { id, hash } = useParams();
  const { search } = useLocation();

  const [state, setState] = useState({ status: 'verifying', message: '' });

  // The link works only once, so StrictMode's second effect run must reuse the same request
  const requestRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    requestRef.current ??= verifyEmail(id, hash, search);

    requestRef.current
      .then((response) => {
        if (!cancelled) {
          setState({
            status: 'success',
            message: response?.message ?? 'Your email address has been verified.',
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            status: 'error',
            message:
              error.status === 403
                ? 'This verification link is invalid or has expired.'
                : (error.data?.message ?? 'Something went wrong. Please try again.'),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, hash, search]);

  return (
    <AuthLayout>
      <div className="auth-heading">
        <h2 className="auth-title">Email verification</h2>
      </div>

      {state.status === 'verifying' && (
        <p className="auth-subtitle" role="status">Verifying your email address…</p>
      )}
      {state.status === 'success' && (
        <p className="form-success" role="status">{state.message}</p>
      )}
      {state.status === 'error' && (
        <p className="form-error" role="alert">{state.message}</p>
      )}

      <BackToLoginLink>Go to login</BackToLoginLink>
    </AuthLayout>
  );
}
