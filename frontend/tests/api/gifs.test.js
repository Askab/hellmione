import { describe, expect, it, vi } from 'vitest';
import { addFavoriteGif, fetchGifCategories, fetchTrendingGifs, removeFavoriteGif, searchGifs } from '../../src/api/gifs';
import { api } from '../../src/api/client';

vi.mock('../../src/api/client', () => ({ api: { get: vi.fn(async () => ({})), put: vi.fn(async () => null), delete: vi.fn(async () => null) } }));

describe('gifs api', () => {
  it('pages trending and search, encoding the query', async () => {
    await fetchTrendingGifs();
    expect(api.get).toHaveBeenLastCalledWith('/api/gifs/trending');
    await fetchTrendingGifs(3);
    expect(api.get).toHaveBeenLastCalledWith('/api/gifs/trending?page=3');
    await searchGifs(' happy birthday & co ', 2);
    expect(api.get).toHaveBeenLastCalledWith('/api/gifs/search?q=happy+birthday+%26+co&page=2');
    await fetchGifCategories();
    expect(api.get).toHaveBeenLastCalledWith('/api/gifs/categories');
  });

  it('adds and removes favourites by id', async () => {
    const gif = { id: '42', url: 'u' };
    await addFavoriteGif(gif);
    expect(api.put).toHaveBeenCalledWith('/api/gifs/favorites/42', gif);
    await removeFavoriteGif('42');
    expect(api.delete).toHaveBeenCalledWith('/api/gifs/favorites/42');
  });
});
