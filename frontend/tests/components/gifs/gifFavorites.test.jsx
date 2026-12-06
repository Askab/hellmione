import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFavoriteGif, fetchFavoriteGifs, removeFavoriteGif } from '../../../src/api/gifs';
import { resetGifFavorites, useGifFavorites } from '../../../src/components/gifs/gifFavorites';
import { gif } from './fixtures';

vi.mock('../../../src/api/gifs');

describe('useGifFavorites', () => {
  beforeEach(() => {
    resetGifFavorites();
    vi.mocked(fetchFavoriteGifs).mockResolvedValue({ items: [gif(1)] });
  });

  it('loads the favourites once for every user of the hook', async () => {
    const first = renderHook(() => useGifFavorites());
    const second = renderHook(() => useGifFavorites());

    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    expect(second.result.current.ids.has('1')).toBe(true);
    expect(fetchFavoriteGifs).toHaveBeenCalledTimes(1);
  });

  it('adds and removes at once (newest first)', async () => {
    vi.mocked(addFavoriteGif).mockResolvedValue(null);
    vi.mocked(removeFavoriteGif).mockResolvedValue(null);
    const { result } = renderHook(() => useGifFavorites());
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(() => result.current.toggle(gif(2)));
    expect(result.current.items.map((item) => item.id)).toEqual(['2', '1']);
    expect(addFavoriteGif).toHaveBeenCalledWith(gif(2));

    await act(() => result.current.toggle(gif(1)));
    expect(result.current.items.map((item) => item.id)).toEqual(['2']);
    expect(removeFavoriteGif).toHaveBeenCalledWith('1');
  });

  it('rolls back when the server refuses', async () => {
    vi.mocked(addFavoriteGif).mockRejectedValue(new Error('422'));
    const { result } = renderHook(() => useGifFavorites());
    await waitFor(() => expect(result.current.status).toBe('ready'));

    await act(async () => {
      await expect(result.current.toggle(gif(2))).rejects.toThrow('422');
    });

    expect(result.current.ids.has('2')).toBe(false);
  });
});
