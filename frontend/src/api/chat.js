import { api } from './client';

export function fetchGroups() {
  return api.get('/api/groups');
}

export function fetchGroup(id) {
  return api.get(`/api/groups/${id}`);
}

// Oldest first; pass `before` (a message id) to load older messages
export function fetchMessages(groupId, before) {
  const query = before ? `?before=${encodeURIComponent(before)}` : '';
  return api.get(`/api/groups/${groupId}/messages${query}`);
}

export function fetchMessage(id) {
  return api.get(`/api/messages/${id}`);
}

export function sendMessage(groupId, text, replyToId) {
  return api.post(`/api/groups/${groupId}/messages`, {
    text,
    ...(replyToId ? { reply_to_id: replyToId } : {}),
  });
}

export function editMessage(id, text) {
  return api.patch(`/api/messages/${id}`, { text });
}

export function deleteMessage(id) {
  return api.delete(`/api/messages/${id}`);
}

export function markGroupRead(groupId) {
  return api.post(`/api/groups/${groupId}/read`);
}

export function sendTyping(groupId) {
  return api.post(`/api/groups/${groupId}/typing`);
}
