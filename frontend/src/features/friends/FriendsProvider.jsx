import { useCallback, useEffect, useMemo, useState } from 'react';
import * as friendsApi from '../../api/friends';
import { useAuth } from '../../auth/useAuth';
import { useRealtimeEvent } from '../../realtime/useRealtimeEvent';
import { useProfile } from '../profile/useProfile';
import { usePresence } from '../presence/usePresence';
import { FriendsContext } from './FriendsContext';

const EMPTY = { friends: [], incoming: [], outgoing: [] };

// Friends, friend requests and my status. Loaded once, then kept live by realtime events
// ('friend.updated' reloads, 'user.statusUpdated' patches the user in place). Also keeps the
// user online (presence heartbeats) while the app is open.
export function FriendsProvider({ children, presence = true }) {
  const { user } = useAuth();
  const { patchProfile } = useProfile();
  const [state, setState] = useState({ status: 'loading', ...EMPTY });

  usePresence(presence);

  const reload = useCallback(() => {
    return friendsApi
      .fetchFriends()
      .then((data) => setState({ status: 'ready', friends: data.friends, incoming: data.incoming, outgoing: data.outgoing }))
      .catch(() => setState((current) => ({ ...current, status: current.status === 'ready' ? 'ready' : 'error' })));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useRealtimeEvent('friend.updated', () => reload());

  useRealtimeEvent('user.statusUpdated', (data) => {
    const userId = Number(data?.user_id);
    if (userId === user?.id) {
      // My other tabs (or the server) changed my status
      patchProfile({
        status_id: data.status_id,
        ...(data.preferred_status_id !== undefined ? { preferred_status_id: data.preferred_status_id } : {}),
        ...(data.status_text !== undefined ? { status_text: data.status_text } : {}),
      });
      return;
    }
    const patch = (list) =>
      list.map((friend) =>
        friend.id === userId
          ? { ...friend, status_id: data.status_id, ...(data.status_text !== undefined ? { status_text: data.status_text } : {}) }
          : friend,
      );
    setState((current) => ({ ...current, friends: patch(current.friends), incoming: patch(current.incoming), outgoing: patch(current.outgoing) }));
  });

  // Each action reloads the lists (the server also sends 'friend.updated')
  const act = useCallback((call) => async (...args) => {
    const result = await call(...args);
    await reload();
    return result;
  }, [reload]);

  const setMyStatus = useCallback(
    async (changes) => {
      const saved = await friendsApi.updateMyStatus(changes);
      patchProfile(saved);
      return saved;
    },
    [patchProfile],
  );

  const value = useMemo(
    () => ({
      ...state,
      reload,
      request: act(friendsApi.sendFriendRequest),
      accept: act(friendsApi.acceptFriendRequest),
      decline: act(friendsApi.declineFriendRequest),
      cancel: act(friendsApi.cancelFriendRequest),
      remove: act(friendsApi.removeFriend),
      openConversation: (userId) => friendsApi.openConversationWith(userId).then((response) => response.group_id),
      setMyStatus,
    }),
    [state, reload, act, setMyStatus],
  );

  return <FriendsContext value={value}>{children}</FriendsContext>;
}
