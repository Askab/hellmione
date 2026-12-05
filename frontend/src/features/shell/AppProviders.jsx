import { Outlet } from 'react-router';
import { ProfileProvider } from '../profile/ProfileProvider';
import { ThemeProvider } from '../theme/ThemeProvider';

// State that only exists while logged in (profile, themes).
export default function AppProviders() {
  return (
    <ProfileProvider>
      <ThemeProvider>
        <Outlet />
      </ThemeProvider>
    </ProfileProvider>
  );
}
