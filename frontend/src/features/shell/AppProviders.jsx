import { Outlet } from 'react-router';
import { RealtimeProvider } from '../../realtime/RealtimeProvider';
import { GroupsProvider } from '../chat/GroupsProvider';
import { ProfileProvider } from '../profile/ProfileProvider';
import { ThemeProvider } from '../theme/ThemeProvider';

// State that only exists while logged in.
export default function AppProviders() {
  return (
    <RealtimeProvider>
      <ProfileProvider>
        <ThemeProvider>
          <GroupsProvider>
            <Outlet />
          </GroupsProvider>
        </ThemeProvider>
      </ProfileProvider>
    </RealtimeProvider>
  );
}
