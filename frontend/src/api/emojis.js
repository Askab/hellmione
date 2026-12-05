import { api } from './client';

export function fetchEmojis() {
  return api.get('/api/emojis');
}

export function createEmoji(name, image) {
  return api.upload('/api/emojis', { name, image });
}

export function replaceEmojiImage(id, image) {
  return api.upload(`/api/emojis/${id}/image`, { image });
}

export function deleteEmoji(id) {
  return api.delete(`/api/emojis/${id}`);
}
