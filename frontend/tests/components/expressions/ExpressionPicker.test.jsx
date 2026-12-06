import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchFavoriteGifs, fetchGifCategories, fetchTrendingGifs } from '../../../src/api/gifs';
import ExpressionPicker from '../../../src/components/expressions/ExpressionPicker';
import { resetGifFavorites } from '../../../src/components/gifs/gifFavorites';

vi.mock('../../../src/api/gifs');
vi.mock('../../../src/components/emoji/emojiData', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEmojiData: () => new Promise(() => {}),
}));

function Harness({ onClose = vi.fn(), initial = 'gif' }) {
  const [tab, setTab] = useState(initial);
  return (
    <>
      <button type="button">outside</button>
      <ExpressionPicker tab={tab} onTabChange={setTab} onClose={onClose} onGif={vi.fn()} onEmoji={vi.fn()} />
    </>
  );
}

describe('ExpressionPicker', () => {
  beforeEach(() => {
    resetGifFavorites();
    vi.mocked(fetchGifCategories).mockResolvedValue({ categories: [] });
    vi.mocked(fetchTrendingGifs).mockResolvedValue({ items: [], has_next: false });
    vi.mocked(fetchFavoriteGifs).mockResolvedValue({ items: [] });
  });

  it('switches between the GIFs and Emoji tabs', async () => {
    render(<Harness />);

    expect(screen.getByRole('tab', { name: 'GIFs' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('searchbox', { name: 'Search GIFs' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('tab', { name: 'Emoji' }));

    expect(screen.getByRole('tab', { name: 'Emoji' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('group', { name: 'Emoji picker' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox', { name: 'Search GIFs' })).not.toBeInTheDocument();
  });

  it('closes with Escape and on outside clicks only', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Emoji' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(screen.getByRole('button', { name: 'outside' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
