import { useAuth } from './auth/useAuth';
import LoginPage from './features/auth/LoginPage';

export default function App() {
  const { user, status, logout } = useAuth();

  // Wait for the initial session check to avoid flashing the login page
  if (status === 'loading') return null;

  if (!user) return <LoginPage />;

  // Temporary placeholder until the real app shell is ported
  return (
    <div style={{ padding: 24, color: '#eef2f4' }}>
      <p>Logged in as {user.name}</p>
      <button type="button" onClick={logout}>Logout</button>
    </div>
  );
}
