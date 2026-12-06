import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { markGroupRead } from '../../../src/api/chat';
import { leaveGroup, muteGroup, pinGroup } from '../../../src/api/groups';
import { fetchBorders } from '../../../src/api/profile';
import { renderWithProviders, testProfile } from '../../support/renderWithProviders';
import ChatHome from '../../../src/features/chat/ChatHome';
import AppShell from '../../../src/features/shell/AppShell';

vi.mock('../../../src/api/profile');
vi.mock('../../../src/api/groups');
vi.mock('../../../src/api/chat');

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

  it('shows unread messages in the tab title, like Discord', () => {
    const chat = { ...GROUPS[0], id: 6, type: 'conversation', name: 'Leon', name_html: 'Leon', unread_count: 3 };
    const { unmount } = renderShell({ groups: { groups: [GROUPS[0], chat] } });
    // Private messages count, plain group messages don't
    expect(document.title).toBe('(3) Hellmione');
    unmount();
    expect(document.title).toBe('Hellmione');

    renderShell({ groups: { groups: GROUPS } });
    expect(document.title).toBe('• Hellmione');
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

  describe('conversation list', () => {
    const CHAT = { ...GROUPS[0], id: 6, type: 'conversation', name: 'Leon', name_html: 'Leon', unread_count: 0 };
    const MUTED = { ...GROUPS[0], id: 7, name: 'Quiet', name_html: 'Quiet', muted: true, unread_count: 0 };

    it('filters to groups or chats, clicking again shows all', async () => {
      renderShell({ groups: { groups: [GROUPS[0], CHAT] } });
      const list = screen.getByRole('navigation', { name: 'Conversation list' });

      await userEvent.click(screen.getByRole('button', { name: 'Chats' }));
      expect(within(list).queryByRole('link', { name: /storage/i })).not.toBeInTheDocument();
      expect(within(list).getByRole('link', { name: /leon/i })).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Groups' }));
      expect(screen.getByRole('button', { name: 'Groups' })).toHaveAttribute('aria-pressed', 'true');
      expect(within(list).queryByRole('link', { name: /leon/i })).not.toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: 'Groups' }));
      expect(within(list).getAllByRole('link')).toHaveLength(2);
    });

    it('marks muted conversations', () => {
      renderShell({ groups: { groups: [MUTED] } });
      expect(screen.getByRole('img', { name: 'Muted' })).toBeInTheDocument();
    });

    it('has a right-click menu: mark as read, pin, mute, leave', async () => {
      vi.mocked(markGroupRead).mockResolvedValue(null);
      vi.mocked(pinGroup).mockResolvedValue(null);
      vi.mocked(muteGroup).mockResolvedValue(null);
      vi.mocked(leaveGroup).mockResolvedValue(null);
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      const { groups } = renderShell({ groups: { groups: GROUPS } });
      const row = () => screen.getByRole('link', { name: /storage/i }).closest('li');

      fireEvent.contextMenu(row());
      await userEvent.click(within(screen.getByRole('menu', { name: 'Actions for Storage' })).getByRole('menuitem', { name: 'Mark as read' }));
      expect(markGroupRead).toHaveBeenCalledWith(5);
      expect(groups.markReadLocally).toHaveBeenCalledWith(5);

      fireEvent.contextMenu(row());
      await userEvent.click(screen.getByRole('menuitem', { name: 'Pin to top' }));
      expect(pinGroup).toHaveBeenCalledWith(5, true);

      fireEvent.contextMenu(row());
      await userEvent.click(screen.getByRole('menuitem', { name: 'For 1 hour' }));
      expect(muteGroup).toHaveBeenCalledWith(5, 60);

      fireEvent.contextMenu(row());
      await userEvent.click(screen.getByRole('menuitem', { name: 'Leave group' }));
      expect(window.confirm).toHaveBeenCalledWith('Leave Storage?');
      expect(leaveGroup).toHaveBeenCalledWith(5);
      expect(groups.reload).toHaveBeenCalled();
    });

    it('private chats cannot be left from the menu', () => {
      renderShell({ groups: { groups: [CHAT] } });

      fireEvent.contextMenu(screen.getByRole('link', { name: /leon/i }).closest('li'));

      expect(screen.queryByRole('menuitem', { name: 'Leave group' })).not.toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: 'Pin to top' })).toBeInTheDocument();
    });

    it('has a Create group button in the header', async () => {
      renderShell();

      await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button', { name: 'Create group' }));

      expect(screen.getByRole('dialog', { name: 'Create group' })).toBeInTheDocument();
    });
  });
});
