import { useEffect, useSyncExternalStore } from 'react';
import { addFavoriteGif, fetchFavoriteGifs, removeFavoriteGif } from '../../api/gifs';

// The user's favourite GIFs, shared by the picker and the stars on GIF messages.
// Loaded once (on first use); toggling is optimistic and rolled back on failure.

const EMPTY = { status: 'idle', items: [], ids: new Set() };
let state = EMPTY;
const listeners = new Set();

function set(next) {
  state = { ...next, ids: new Set(next.items.map((gif) => gif.id)) };
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function loadGifFavorites() {
  if (state.status === 'loading' || state.status === 'ready') return;
  set({ status: 'loading', items: state.items });
  fetchFavoriteGifs()
    .then((response) => set({ status: 'ready', items: response.items ?? [] }))
    .catch(() => set({ status: 'error', items: state.items }));
}

export async function toggleGifFavorite(gif) {
  const before = state;
  const favorite = state.ids.has(gif.id);
  set({ status: state.status, items: favorite ? state.items.filter((item) => item.id !== gif.id) : [gif, ...state.items] });
  try {
    if (favorite) await removeFavoriteGif(gif.id);
    else await addFavoriteGif(gif);
  } catch (error) {
    set(before);
    throw error;
  }
}

// For tests
export function resetGifFavorites() {
  state = EMPTY;
  listeners.forEach((listener) => listener());
}

export function useGifFavorites() {
  const current = useSyncExternalStore(subscribe, () => state);
  useEffect(loadGifFavorites, []);
  return { ...current, toggle: toggleGifFavorite };
}
