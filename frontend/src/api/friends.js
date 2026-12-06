import { api } from './client';

// Friends window and presence (see backend FriendController / PresenceController)

// { friends, incoming, outgoing } – users with status_id, status_text, avatar, nameplate…
export function fetchFriends() {
  return api.get('/api/friends');
}

// { result: 'requested' | 'accepted' } (accepted: they had already asked me)
export function sendFriendRequest(email) {
  return api.post('/api/friends/requests', { email: email.trim() });
}

export function acceptFriendRequest(userId) {
  return api.post(`/api/friends/requests/${userId}/accept`);
}

export function declineFriendRequest(userId) {
  return api.post(`/api/friends/requests/${userId}/decline`);
}

export function cancelFriendRequest(userId) {
  return api.delete(`/api/friends/requests/${userId}`);
}

export function removeFriend(userId) {
  return api.delete(`/api/friends/${userId}`);
}

// { group_id } of the private conversation (created when there is none)
export function openConversationWith(userId) {
  return api.post(`/api/friends/${userId}/conversation`);
}

// { status_id, preferred_status_id, status_text }
export function updateMyStatus(changes) {
  return api.patch('/api/profile/status', changes);
}

export function sendPresenceHeartbeat(tabId) {
  return api.post('/api/presence/heartbeat', { tab_id: tabId });
}

// When the tab closes: keepalive lets the request finish after the page is gone
export function sendPresenceLeave(tabId) {
  return api.post('/api/presence/leave', { tab_id: tabId }, { keepalive: true });
}
