import { Navigate, Outlet } from 'react-router';
import { useAuth } from './useAuth';

// Routes that need a session. Also catches the user being cleared after a 401.
export default function RequireAuth() {
  const { user } = useAuth();

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
