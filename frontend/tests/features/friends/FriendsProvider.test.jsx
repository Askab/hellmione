import { act, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as friendsApi from '../../../src/api/friends';
import { AuthContext } from '../../../src/auth/AuthContext';
import { FriendsProvider } from '../../../src/features/friends/FriendsProvider';
import { useFriends } from '../../../src/features/friends/useFriends';
import { ProfileContext } from '../../../src/features/profile/ProfileContext';
import { EventBus } from '../../../src/realtime/EventBus';
import { RealtimeContext } from '../../../src/realtime/RealtimeContext';

vi.mock('../../../src/api/friends');

const LEON = { id: 2, name: 'Leon', status_id: 1, status_text: 'Hi' };
const captured = {};

function Probe() {
  const friends = useFriends();
  useEffect(() => {
    captured.api = friends;
  });
  return <p>{friends.status}:{friends.friends.map((friend) => `${friend.name}/${friend.status_id}/${friend.status_text}`).join(',')}:{friends.incoming.length}</p>;
}

function renderProvider() {
  const bus = new EventBus();
  const patchProfile = vi.fn();
  render(
    <AuthContext value={{ user: { id: 1, name: 'Santy' }, status: 'ready' }}>
      <RealtimeContext value={{ bus, echo: null, status: 'connected' }}>
        <ProfileContext value={{ profile: { id: 1 }, patchProfile }}>
          <FriendsProvider presence={false}>
            <Probe />
          </FriendsProvider>
        </ProfileContext>
      </RealtimeContext>
    </AuthContext>,
  );
  return { bus, patchProfile };
}

describe('FriendsProvider', () => {
  beforeEach(() => {
    vi.mocked(friendsApi.fetchFriends).mockResolvedValue({ friends: [LEON], incoming: [{ id: 3, name: 'Ada' }], outgoing: [] });
  });

  it('loads friends and requests', async () => {
    renderProvider();
    expect(await screen.findByText('ready:Leon/1/Hi:1')).toBeInTheDocument();
  });

  it('reloads on friend.updated', async () => {
    const { bus } = renderProvider();
    await screen.findByText('ready:Leon/1/Hi:1');
    vi.mocked(friendsApi.fetchFriends).mockResolvedValue({ friends: [], incoming: [], outgoing: [] });

    act(() => bus.emit('friend.updated', { user_id: 2 }));

    expect(await screen.findByText('ready::0')).toBeInTheDocument();
  });

  it("patches a friend's status and my own profile from status events", async () => {
    const { bus, patchProfile } = renderProvider();
    await screen.findByText('ready:Leon/1/Hi:1');

    act(() => bus.emit('user.statusUpdated', { user_id: 2, status_id: 3, status_text: 'Busy now' }));
    expect(screen.getByText('ready:Leon/3/Busy now:1')).toBeInTheDocument();

    act(() => bus.emit('user.statusUpdated', { user_id: 1, status_id: 7, preferred_status_id: 4, status_text: 'x' }));
    expect(patchProfile).toHaveBeenCalledWith({ status_id: 7, preferred_status_id: 4, status_text: 'x' });
  });

  it('reloads after an action and saves my status into the profile', async () => {
    const { patchProfile } = renderProvider();
    await screen.findByText('ready:Leon/1/Hi:1');
    vi.mocked(friendsApi.acceptFriendRequest).mockResolvedValue(null);
    vi.mocked(friendsApi.updateMyStatus).mockResolvedValue({ status_id: 3, preferred_status_id: 3, status_text: '' });
    vi.mocked(friendsApi.openConversationWith).mockResolvedValue({ group_id: 9 });

    await act(() => captured.api.accept(3));
    expect(friendsApi.acceptFriendRequest).toHaveBeenCalledWith(3);
    expect(friendsApi.fetchFriends).toHaveBeenCalledTimes(2);

    await act(() => captured.api.setMyStatus({ status_id: 3 }));
    expect(patchProfile).toHaveBeenCalledWith({ status_id: 3, preferred_status_id: 3, status_text: '' });

    await expect(captured.api.openConversation(2)).resolves.toBe(9);
  });

  it('reports a failed first load', async () => {
    vi.mocked(friendsApi.fetchFriends).mockRejectedValue(new Error('500'));
    renderProvider();
    await waitFor(() => expect(screen.getByText(/^error:/)).toBeInTheDocument());
  });
});
