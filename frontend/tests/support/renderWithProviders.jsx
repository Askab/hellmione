import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { AuthContext } from '../../src/auth/AuthContext';
import { CustomEmojiContext } from '../../src/components/emoji/CustomEmojiContext';
import { CallContext, CallLevelsContext } from '../../src/features/call/CallContext';
import { FriendsContext } from '../../src/features/friends/FriendsContext';
import { GroupsContext } from '../../src/features/chat/GroupsContext';
import { ProfileContext } from '../../src/features/profile/ProfileContext';
import { RealtimeContext } from '../../src/realtime/RealtimeContext';
import { EventBus } from '../../src/realtime/EventBus';
import { ThemeContext } from '../../src/features/theme/ThemeContext';
import RouteMarker from './RouteMarker';

export const testProfile = {
  id: 1,
  name: 'Santy',
  html_name: '<b>Santy</b>',
  email: 'santy@example.com',
  title: 'Lowcost Dev',
  status_text: null,
  status_id: 1,
  avatar_url: '/api/files/18',
  cover_url: '/api/files/22',
  nameplate_url: null,
  border: null,
};

// Renders `element` at `path` with auth, profile and theme contexts.
// Override any context value; returns the contexts so tests can assert calls.
export function renderWithProviders(
  element,
  { path = '/', url = path, auth = {}, profile = {}, theme = {}, groups = {}, customEmojis = [], call = {}, friends = {}, routes = null } = {},
) {
  const authValue = { user: { id: 1, name: 'Santy' }, status: 'ready', login: vi.fn(), logout: vi.fn(), ...auth };
  const profileValue = {
    profile: { ...testProfile },
    status: 'ready',
    setProfile: vi.fn(),
    patchProfile: vi.fn(),
    reload: vi.fn(),
    ...profile,
  };
  const themeValue = {
    status: 'ready',
    themes: [],
    activeTheme: null,
    activeThemeId: null,
    setPreviewData: vi.fn(),
    activate: vi.fn().mockResolvedValue(),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    remove: vi.fn().mockResolvedValue(),
    reload: vi.fn(),
    ...theme,
  };

  const groupsValue = {
    groups: [],
    status: 'ready',
    reload: vi.fn(),
    markReadLocally: vi.fn(),
    ...groups,
  };
  const emojiValue = { emojis: customEmojis, reload: vi.fn() };
  const callValue = {
    call: { status: 'idle', groupId: null, participants: [], muted: false, deafened: false, camera: false, screen: false, error: null },
    activeCalls: {},
    liveCalls: {},
    canShareScreen: true,
    speaking: new Set(),
    quality: 'unknown',
    volumes: {},
    muted: false,
    deafened: false,
    error: '',
    clearError: vi.fn(),
    join: vi.fn(),
    leave: vi.fn(),
    toggleMute: vi.fn(),
    toggleDeafen: vi.fn(),
    setVolume: vi.fn(),
    toggleCamera: vi.fn(),
    startScreenShare: vi.fn(),
    stopScreenShare: vi.fn(),
    watchStream: vi.fn(),
    stopWatching: vi.fn(),
    ...call,
  };
  const friendsValue = {
    status: 'ready',
    friends: [],
    incoming: [],
    outgoing: [],
    reload: vi.fn(),
    request: vi.fn(),
    accept: vi.fn(),
    decline: vi.fn(),
    cancel: vi.fn(),
    remove: vi.fn(),
    openConversation: vi.fn(),
    setMyStatus: vi.fn(),
    ...friends,
  };
  // Emit realtime events in tests with `realtime.bus.emit(type, data)`
  const realtimeValue = { bus: new EventBus(), echo: null, status: 'connected' };

  const result = render(
    <AuthContext value={authValue}>
      <RealtimeContext value={realtimeValue}>
        <ProfileContext value={profileValue}>
          <ThemeContext value={themeValue}>
            <GroupsContext value={groupsValue}>
              <CustomEmojiContext value={emojiValue}>
                <FriendsContext value={friendsValue}>
                <CallContext value={callValue}>
                  <CallLevelsContext value={{ speaking: callValue.speaking, quality: callValue.quality }}>
                    <MemoryRouter initialEntries={[url]}>
                      <Routes>
                        {routes ?? <Route path={path} element={element} />}
                        <Route path="*" element={<RouteMarker />} />
                      </Routes>
                    </MemoryRouter>
                  </CallLevelsContext>
                </CallContext>
                </FriendsContext>
              </CustomEmojiContext>
            </GroupsContext>
          </ThemeContext>
        </ProfileContext>
      </RealtimeContext>
    </AuthContext>,
  );

  return {
    ...result,
    auth: authValue,
    profile: profileValue,
    theme: themeValue,
    groups: groupsValue,
    realtime: realtimeValue,
    customEmojis: emojiValue,
    call: callValue,
    friends: friendsValue,
  };
}

// A File with a given size (jsdom files are tiny otherwise)
export function makeFile(name, sizeBytes = 1024, type = 'image/png') {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}
