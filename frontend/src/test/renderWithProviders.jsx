import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { AuthContext } from '../auth/AuthContext';
import { ProfileContext } from '../features/profile/ProfileContext';
import { ThemeContext } from '../features/theme/ThemeContext';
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
export function renderWithProviders(element, { path = '/', url = path, auth = {}, profile = {}, theme = {} } = {}) {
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

  const result = render(
    <AuthContext value={authValue}>
      <ProfileContext value={profileValue}>
        <ThemeContext value={themeValue}>
          <MemoryRouter initialEntries={[url]}>
            <Routes>
              <Route path={path} element={element} />
              <Route path="*" element={<RouteMarker />} />
            </Routes>
          </MemoryRouter>
        </ThemeContext>
      </ProfileContext>
    </AuthContext>,
  );

  return { ...result, auth: authValue, profile: profileValue, theme: themeValue };
}

// A File with a given size (jsdom files are tiny otherwise)
export function makeFile(name, sizeBytes = 1024, type = 'image/png') {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}
