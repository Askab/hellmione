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

// `html` comes from the mini editor; the server sanitizes it
export function sendMessage(groupId, html, replyToId, fileIds = []) {
  return api.post(`/api/groups/${groupId}/messages`, {
    html,
    ...(replyToId ? { reply_to_id: replyToId } : {}),
    ...(fileIds.length ? { file_ids: fileIds } : {}),
  });
}

export function editMessage(id, html) {
  return api.patch(`/api/messages/${id}`, { html });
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

// Adds or removes the current user's reaction; returns the updated message.
// `emoji` is a unicode emoji or a custom emoticon as ":name:".
export function toggleReaction(messageId, emoji) {
  return api.post(`/api/messages/${messageId}/reactions`, { emoji });
}

// Pins/unpins for the whole group; returns the updated message
export function setMessagePinned(messageId, pinned) {
  return api.put(`/api/messages/${messageId}/pin`, { pinned });
}

// { emojis: [...] } – the current user's most used reactions
export function fetchFrequentReactions() {
  return api.get('/api/reactions/frequent');
}
