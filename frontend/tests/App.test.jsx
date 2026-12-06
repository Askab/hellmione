import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAuthConfig } from '../src/api/auth';
import { fetchGroups } from '../src/api/chat';
import { fetchBorders, fetchProfile } from '../src/api/profile';
import { fetchThemes } from '../src/api/themes';
import App from '../src/App';
import { AuthContext } from '../src/auth/AuthContext';

import { fetchFriends, sendPresenceHeartbeat, sendPresenceLeave } from '../src/api/friends';
vi.mock('../src/api/auth');
vi.mock('../src/api/profile');
vi.mock('../src/api/themes');
vi.mock('../src/api/chat');
vi.mock('../src/api/friends');
vi.mock('../src/api/client', async (importOriginal) => ({
  ...(await importOriginal()),
  // RealtimeProvider asks for the websocket config; no websocket in tests
  api: { get: vi.fn().mockRejectedValue(new Error('offline')) },
}));

function renderApp(url, auth) {
  return render(
    <AuthContext value={{ user: null, status: 'ready', login: vi.fn(), logout: vi.fn(), ...auth }}>
      <MemoryRouter initialEntries={[url]}>
        <App />
      </MemoryRouter>
    </AuthContext>,
  );
}

const user = { id: 1, name: 'John', email: 'john@example.com' };

describe('App routing', () => {
  beforeEach(() => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ registration_enabled: false });
    vi.mocked(fetchProfile).mockResolvedValue({ ...user, html_name: null, avatar_url: null, nameplate_url: null });
    vi.mocked(fetchThemes).mockResolvedValue({ themes: [], active_theme_id: null });
    vi.mocked(fetchBorders).mockResolvedValue([]);
    vi.mocked(fetchGroups).mockResolvedValue([]);
    vi.mocked(fetchFriends).mockResolvedValue({ friends: [], incoming: [], outgoing: [] });
    vi.mocked(sendPresenceHeartbeat).mockResolvedValue(null);
    vi.mocked(sendPresenceLeave).mockResolvedValue(null);
  });

  it('renders nothing while the session check is running', () => {
    const { container } = renderApp('/', { status: 'loading' });

    expect(container).toBeEmptyDOMElement();
  });

  it('sends guests from the app to the login page', () => {
    renderApp('/');

    expect(screen.getByRole('button', { name: /^login$/i })).toBeInTheDocument();
  });

  it('sends logged-in users away from the login page', async () => {
    renderApp('/login', { user });

    expect(await screen.findByRole('heading', { name: /welcome to hellmione, john/i })).toBeInTheDocument();
  });

  it('opens the settings dialog on /settings/:page', async () => {
    renderApp('/settings/password', { user });

    expect(await screen.findByRole('dialog', { name: /settings/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Password' })).toBeInTheDocument();
  });

  it('redirects /settings to the profile page', async () => {
    renderApp('/settings', { user });

    expect(await screen.findByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
  });

  it('redirects an unknown settings page to the profile page', async () => {
    renderApp('/settings/nope', { user });

    expect(await screen.findByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows the forgot password page to guests', () => {
    renderApp('/forgot-password');

    expect(screen.getByRole('heading', { name: /forgot your password/i })).toBeInTheDocument();
  });

  it('redirects unknown paths to the app (and guests on to login)', () => {
    renderApp('/does-not-exist');

    expect(screen.getByRole('button', { name: /^login$/i })).toBeInTheDocument();
  });
});
