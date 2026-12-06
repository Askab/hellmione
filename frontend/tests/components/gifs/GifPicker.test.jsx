import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addFavoriteGif, fetchFavoriteGifs, fetchGifCategories, fetchTrendingGifs, searchGifs } from '../../../src/api/gifs';
import GifPicker from '../../../src/components/gifs/GifPicker';
import { resetGifFavorites } from '../../../src/components/gifs/gifFavorites';
import { gif } from './fixtures';

vi.mock('../../../src/api/gifs');

describe('GifPicker', () => {
  beforeEach(() => {
    resetGifFavorites();
    vi.mocked(fetchGifCategories).mockResolvedValue({ categories: [{ term: 'hello', preview_url: 'https://static.klipy.com/c', poster_url: null }, { term: 'lol', preview_url: null, poster_url: null }] });
    vi.mocked(fetchTrendingGifs).mockResolvedValue({ items: [gif(1), gif(2)], has_next: true });
    vi.mocked(fetchFavoriteGifs).mockResolvedValue({ items: [gif(9)] });
    vi.mocked(searchGifs).mockResolvedValue({ items: [gif(5, { title: 'Hello there' })], has_next: false });
    vi.mocked(addFavoriteGif).mockResolvedValue(null);
  });

  it('starts with Favourites, Trending and the category tiles, focused on the search', async () => {
    render(<GifPicker onSelect={vi.fn()} />);

    const tiles = screen.getByRole('list', { name: 'GIF categories' });
    expect(within(tiles).getByRole('button', { name: /favourites/i })).toBeInTheDocument();
    expect(within(tiles).getByRole('button', { name: /trending gifs/i })).toBeInTheDocument();
    expect(await within(tiles).findByRole('button', { name: 'hello' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search GIFs' })).toHaveFocus();
    expect(screen.getByText('Powered by KLIPY')).toBeInTheDocument();
  });

  it('searches as you type and sends the clicked GIF', async () => {
    const onSelect = vi.fn();
    render(<GifPicker onSelect={onSelect} />);

    await userEvent.type(screen.getByRole('searchbox'), 'hello');
    await userEvent.click(await screen.findByRole('button', { name: 'Send Hello there' }));

    expect(searchGifs).toHaveBeenLastCalledWith('hello', 1);
    expect(onSelect).toHaveBeenCalledWith(gif(5, { title: 'Hello there' }));
  });

  it('a category tile searches for its term; back returns to the start', async () => {
    render(<GifPicker onSelect={vi.fn()} />);

    await userEvent.click(await screen.findByRole('button', { name: 'hello' }));
    expect(screen.getByRole('searchbox')).toHaveValue('hello');
    expect(await screen.findByRole('list', { name: 'hello' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Back to GIF categories' }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.getByRole('list', { name: 'GIF categories' })).toBeInTheDocument();
  });

  it('shows trending GIFs and loads more pages without duplicates', async () => {
    vi.mocked(fetchTrendingGifs)
      .mockResolvedValueOnce({ items: [gif(1)], has_next: true }) // cover of the tile
      .mockResolvedValueOnce({ items: [gif(1), gif(2)], has_next: true })
      .mockResolvedValueOnce({ items: [gif(2), gif(3)], has_next: false });
    render(<GifPicker onSelect={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: /trending gifs/i }));
    const grid = await screen.findByRole('list', { name: 'Trending GIFs' });
    expect(within(grid).getAllByRole('listitem')).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));

    await waitFor(() => expect(within(grid).getAllByRole('listitem')).toHaveLength(3));
    expect(fetchTrendingGifs).toHaveBeenLastCalledWith(2);
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('stars a GIF and lists the favourites', async () => {
    render(<GifPicker onSelect={vi.fn()} />);
    await userEvent.type(screen.getByRole('searchbox'), 'hello');

    const star = await screen.findByRole('button', { name: 'Add Hello there to favourites' });
    await userEvent.click(star);
    expect(addFavoriteGif).toHaveBeenCalledWith(gif(5, { title: 'Hello there' }));
    expect(screen.getByRole('button', { name: 'Remove Hello there from favourites' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Back to GIF categories' }));
    await userEvent.click(screen.getByRole('button', { name: /favourites/i }));
    const grid = screen.getByRole('list', { name: 'Favourites' });
    expect(within(grid).getByRole('button', { name: 'Send Hello there' })).toBeInTheDocument();
    expect(within(grid).getByRole('button', { name: 'Send Gif 9' })).toBeInTheDocument();
  });

  it('moves between GIFs with the arrow keys', async () => {
    vi.mocked(searchGifs).mockResolvedValue({ items: [gif(1), gif(2), gif(3)], has_next: false });
    render(<GifPicker onSelect={vi.fn()} />);
    await userEvent.type(screen.getByRole('searchbox'), 'x');
    const first = await screen.findByRole('button', { name: 'Send Gif 1' });
    first.focus();

    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Send Gif 2' })).toHaveFocus();
    fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });
    expect(first).toHaveFocus();
  });

  it('tells when nothing is found or loading fails', async () => {
    vi.mocked(searchGifs).mockResolvedValueOnce({ items: [], has_next: false }).mockRejectedValueOnce(new Error('500'));
    render(<GifPicker onSelect={vi.fn()} />);

    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText('No GIFs found for “zzz”.')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'y');
    expect(await screen.findByRole('alert')).toHaveTextContent('GIFs could not be loaded.');
  });

  it('explains an empty favourites list', async () => {
    vi.mocked(fetchFavoriteGifs).mockResolvedValue({ items: [] });
    render(<GifPicker onSelect={vi.fn()} />);
    await act(async () => {});

    await userEvent.click(screen.getByRole('button', { name: /favourites/i }));

    expect(screen.getByText(/No favourites yet/)).toBeInTheDocument();
  });
});
