import { Outlet } from 'react-router';
import { CustomEmojiProvider } from '../../components/emoji/CustomEmojiProvider';
import { RealtimeProvider } from '../../realtime/RealtimeProvider';
import { CallProvider } from '../call/CallProvider';
import { GroupsProvider } from '../chat/GroupsProvider';
import { FriendsProvider } from '../friends/FriendsProvider';
import { ProfileProvider } from '../profile/ProfileProvider';
import { ThemeProvider } from '../theme/ThemeProvider';

// State that only exists while logged in.
export default function AppProviders() {
  return (
    <RealtimeProvider>
      <ProfileProvider>
        <ThemeProvider>
          <GroupsProvider>
            <FriendsProvider>
              <CustomEmojiProvider>
                <CallProvider>
                  <Outlet />
                </CallProvider>
              </CustomEmojiProvider>
            </FriendsProvider>
          </GroupsProvider>
        </ThemeProvider>
      </ProfileProvider>
    </RealtimeProvider>
  );
}
