import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { fetchBorders } from '../../../src/api/profile';
import { renderWithProviders, testProfile } from '../../support/renderWithProviders';
import ChatHome from '../../../src/features/chat/ChatHome';
import AppShell from '../../../src/features/shell/AppShell';

vi.mock('../../../src/api/profile');

const GROUPS = [
  {
    id: 5,
    type: 'group',
    name: 'Storage',
    name_html: 'Storage',
    title: null,
    avatar_url: null,
    member_count: 1,
    unread_count: 2,
    unread_mentions_count: 0,
    last_message: { id: 1, author_name: 'Santy', text: 'Init...', created_at: '2026-01-01T00:00:00Z' },
  },
];

function renderShell({ url = '/', profile, groups, call } = {}) {
  return renderWithProviders(null, {
    url,
    profile,
    groups,
    call,
    routes: (
      <Route path="/" element={<AppShell />}>
        <Route element={<ChatHome />}>
          <Route index element={null} />
          <Route path="settings/:page" element={null} />
        </Route>
      </Route>
    ),
  });
}

describe('AppShell', () => {
  it('shows the user bar with formatted name, title and nameplate', () => {
    renderShell({ profile: { profile: { ...testProfile, nameplate_url: '/api/files/30' } } });

    const userBar = screen.getByRole('region', { name: /your account/i });
    expect(userBar).toHaveTextContent('Santy');
    expect(userBar).toHaveTextContent('Lowcost Dev');
    expect(userBar.querySelector('b')).toHaveTextContent('Santy');

    const plate = userBar.querySelector('[data-testid="nameplate"]');
    expect(plate).toHaveClass('nameplate--has-image');
    expect(plate.style.getPropertyValue('--nameplate-image')).toBe('url("/api/files/30")');
    // Like Discord, the nameplate is behind the avatar too
    expect(plate.querySelector('.avatar')).not.toBeNull();
    expect(plate).toHaveTextContent('Santy');
  });

  it('lists conversations with preview and unread badge', () => {
    renderShell({ groups: { groups: GROUPS } });

    const link = screen.getByRole('link', { name: /storage/i });
    expect(link).toHaveAttribute('href', '/groups/5');
    expect(link).toHaveTextContent('Santy: Init...');
    expect(screen.getByLabelText('2 unread')).toBeInTheDocument();
  });

  it('opens settings over the current page from the gear button', async () => {
    vi.mocked(fetchBorders).mockResolvedValue([]);
    renderShell();

    await userEvent.click(screen.getByRole('link', { name: 'Settings' }));

    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /welcome to hellmione, santy/i })).toBeInTheDocument();
  });

  it('greets the user and handles a missing profile', () => {
    renderShell({ profile: { profile: null } });

    expect(screen.getByRole('heading', { name: 'Welcome to Hellmione!' })).toBeInTheDocument();
  });

  it('mutes and deafens from the user bar', async () => {
    const { call } = renderShell({ call: { muted: true } });

    const userBar = screen.getByRole('region', { name: /your account/i });
    const unmute = within(userBar).getByRole('button', { name: 'Unmute' });
    expect(unmute).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(unmute);
    await userEvent.click(within(userBar).getByRole('button', { name: 'Deafen' }));

    expect(call.toggleMute).toHaveBeenCalled();
    expect(call.toggleDeafen).toHaveBeenCalled();
  });

  it('shows a call indicator in the conversation list', () => {
    renderShell({ groups: { groups: GROUPS }, call: { activeCalls: { 5: [1, 2] } } });

    expect(screen.getByRole('link', { name: /storage/i })).toHaveTextContent('2 in call');
    expect(screen.getByRole('link', { name: /storage/i })).not.toHaveTextContent('Live');
  });

  it('marks calls where someone shares the screen', () => {
    renderShell({ groups: { groups: GROUPS }, call: { activeCalls: { 5: [1, 2] }, liveCalls: { 5: true } } });

    expect(screen.getByRole('link', { name: /storage/i })).toHaveTextContent('Live');
  });

  it("shows the other user's nameplate behind a conversation in the list", () => {
    const conversation = { ...GROUPS[0], id: 9, type: 'conversation', name: 'Leon', name_html: 'Leon', nameplate_url: '/api/files/30' };
    renderShell({ groups: { groups: [GROUPS[0], conversation] } });

    const row = screen.getByRole('link', { name: /leon/i });
    expect(row).toHaveClass('nameplate--has-image');
    expect(row.style.getPropertyValue('--nameplate-image')).toBe('url("/api/files/30")');
    expect(screen.getByRole('link', { name: /storage/i })).not.toHaveClass('nameplate--has-image');
  });

  it('shows my chosen status on my avatar', () => {
    renderShell({ profile: { profile: { ...testProfile, status_id: 3, preferred_status_id: 3 } } });

    const userBar = screen.getByRole('region', { name: /your account/i });
    expect(within(userBar).getByRole('img', { name: 'Busy' })).toHaveStyle({ background: '#ff4d4d' });
  });

  it('shows Invisible to me while others see me offline', () => {
    renderShell({ profile: { profile: { ...testProfile, status_id: 7, preferred_status_id: 4 } } });

    expect(within(screen.getByRole('region', { name: /your account/i })).getByRole('img', { name: 'Invisible' })).toBeInTheDocument();
  });

  it('falls back to the visible status for old profiles', () => {
    renderShell({ profile: { profile: { ...testProfile, status_id: 2, preferred_status_id: 0 } } });

    expect(within(screen.getByRole('region', { name: /your account/i })).getByRole('img', { name: 'Away' })).toBeInTheDocument();
  });
});
