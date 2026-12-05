import { Navigate, Route, Routes } from 'react-router';
import GuestOnly from './auth/GuestOnly';
import RequireAuth from './auth/RequireAuth';
import { useAuth } from './auth/useAuth';
import ForgotPasswordPage from './features/auth/ForgotPasswordPage';
import LoginPage from './features/auth/LoginPage';
import RegisterPage from './features/auth/RegisterPage';
import ResetPasswordPage from './features/auth/ResetPasswordPage';
import VerifyEmailPage from './features/auth/VerifyEmailPage';
import SettingsModal from './features/settings/SettingsModal';
import AppProviders from './features/shell/AppProviders';
import AppShell from './features/shell/AppShell';

export default function App() {
  const { status } = useAuth();

  // Wait for the initial session check to avoid flashing the login page
  if (status === 'loading') return null;

  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      {/* Works with or without a session */}
      <Route path="/verify-email/:id/:hash" element={<VerifyEmailPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppProviders />}>
          <Route path="/" element={<AppShell />}>
            <Route path="settings" element={<Navigate to="/settings/profile" replace />} />
            <Route path="settings/:page" element={<SettingsModal />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
