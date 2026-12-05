import { Navigate, Route, Routes } from 'react-router';
import GuestOnly from './auth/GuestOnly';
import RequireAuth from './auth/RequireAuth';
import { useAuth } from './auth/useAuth';
import ForgotPasswordPage from './features/auth/ForgotPasswordPage';
import LoginPage from './features/auth/LoginPage';
import RegisterPage from './features/auth/RegisterPage';
import ResetPasswordPage from './features/auth/ResetPasswordPage';
import VerifyEmailPage from './features/auth/VerifyEmailPage';
import ChatHome from './features/chat/ChatHome';
import ChatView from './features/chat/ChatView';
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
          {/* The settings dialog is a child route, so the page under it stays mounted */}
          <Route path="/" element={<AppShell />}>
            <Route element={<ChatHome />}>
              <Route index element={null} />
              <Route path="settings/:page" element={null} />
            </Route>
            <Route path="groups/:groupId" element={<ChatView />}>
              <Route path="settings/:page" element={null} />
            </Route>
            <Route path="settings" element={<Navigate to="/settings/profile" replace />} />
            <Route path="groups/:groupId/settings" element={<Navigate to="profile" replace />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
