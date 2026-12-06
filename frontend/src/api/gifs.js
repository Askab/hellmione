import { api } from './client';

// GIF picker (Klipy, through our API). A GIF:
// { id, title, url (video for messages), preview_url (small video), poster_url, width, height }

// { items, has_next }
export function fetchTrendingGifs(page = 1) {
  return api.get(`/api/gifs/trending${page > 1 ? `?page=${page}` : ''}`);
}

// { items, has_next }
export function searchGifs(query, page = 1) {
  const params = new URLSearchParams({ q: query.trim() });
  if (page > 1) params.set('page', page);
  return api.get(`/api/gifs/search?${params}`);
}

// { categories: [{ term, preview_url, poster_url }] }
export function fetchGifCategories() {
  return api.get('/api/gifs/categories');
}

// { items } – newest first
export function fetchFavoriteGifs() {
  return api.get('/api/gifs/favorites');
}

export function addFavoriteGif(gif) {
  return api.put(`/api/gifs/favorites/${encodeURIComponent(gif.id)}`, gif);
}

export function removeFavoriteGif(id) {
  return api.delete(`/api/gifs/favorites/${encodeURIComponent(id)}`);
}
