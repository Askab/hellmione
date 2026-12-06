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

// The page around a message (a jump from search), oldest first
export function fetchMessagesAround(groupId, messageId) {
  return api.get(`/api/groups/${groupId}/messages?around=${encodeURIComponent(messageId)}`);
}

// Messages newer than `afterId`, oldest first (scrolling down after a jump)
export function fetchNewerMessages(groupId, afterId) {
  return api.get(`/api/groups/${groupId}/messages?after=${encodeURIComponent(afterId)}`);
}

// Search in a conversation: { messages, total (first page), has_more }
// params: { q, from, has: [], before, after, during, sort: 'newest'|'oldest', cursor }
export function searchMessages(groupId, params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach((item) => query.append(`${key}[]`, item));
    else if (value !== undefined && value !== null && value !== '') query.set(key, value);
  });
  return api.get(`/api/groups/${groupId}/messages/search?${query}`);
}

export function fetchMessage(id) {
  return api.get(`/api/messages/${id}`);
}

// `html` comes from the mini editor; the server sanitizes it
// `gif`: a GIF from the picker ({ id, title, url, preview_url, poster_url, width, height })
export function sendMessage(groupId, html, replyToId, fileIds = [], gif = null) {
  return api.post(`/api/groups/${groupId}/messages`, {
    html,
    ...(replyToId ? { reply_to_id: replyToId } : {}),
    ...(fileIds.length ? { file_ids: fileIds } : {}),
    ...(gif ? { gif } : {}),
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

// The files of a group: { files, has_more, extensions?, uploaders? } (filter lists on the first page)
// filters: { q, ext: [], uploader_id, kind (image|video|audio|text), from, to (YYYY-MM-DD), sort: name|size|date|uploader, direction: asc|desc },
// cursor: the last file's `cursor` for the next page
export function fetchGroupFiles(groupId, filters = {}, cursor = null) {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  (filters.ext ?? []).forEach((ext) => params.append('ext[]', ext));
  if (filters.uploader_id) params.set('uploader_id', filters.uploader_id);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.kind) params.set('kind', filters.kind);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.direction) params.set('direction', filters.direction);
  if (cursor) params.set('cursor', cursor);
  const query = params.toString();
  return api.get(`/api/groups/${groupId}/files${query ? `?${query}` : ''}`);
}

// Pinned messages of a conversation, latest pin first (each with pinned_by and pinned_at)
export function fetchPinnedMessages(groupId) {
  return api.get(`/api/groups/${groupId}/pins`);
}
