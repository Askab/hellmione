import { Navigate, Outlet } from 'react-router';
import { useAuth } from './useAuth';

// Routes for logged-out users (login, register…). Logged-in users go to the app.
export default function GuestOnly() {
  const { user } = useAuth();

  return user ? <Navigate to="/" replace /> : <Outlet />;
}
