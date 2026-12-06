import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmoji, deleteEmoji, fetchEmojis, replaceEmojiImage } from '../../../src/api/emojis';
import { ApiError } from '../../../src/api/client';
import { makeFile, renderWithProviders } from '../../support/renderWithProviders';
import EmoticonSettings from '../../../src/features/settings/EmoticonSettings';

vi.mock('../../../src/api/emojis');

const EMOJIS = [
  { id: 1, name: 'wednesday', url: '/api/files/1', created_at: '2026-01-01T00:00:00Z' },
  { id: 2, name: 'trollface', url: '/api/files/2', created_at: '2026-03-01T00:00:00Z' },
  { id: 3, name: 'HAHAH', url: '/api/files/3', created_at: '2026-02-01T00:00:00Z' },
];

const names = () => screen.getAllByRole('listitem').map((item) => item.querySelector('.emoticon-card__name').textContent);

describe('EmoticonSettings', () => {
  beforeEach(() => {
    vi.mocked(fetchEmojis).mockResolvedValue(EMOJIS);
    vi.mocked(createEmoji).mockReset();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:preview');
    globalThis.URL.revokeObjectURL = vi.fn();
  });

  it('lists emoticons sorted by name and shows the count', async () => {
    renderWithProviders(<EmoticonSettings />);

    await screen.findByText('trollface');
    expect(names()).toEqual(['HAHAH', 'trollface', 'wednesday']);
    expect(screen.getByText(/3 emoticons/)).toBeInTheDocument();
  });

  it('filters by search', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.type(screen.getByRole('searchbox'), 'TROLL');

    expect(names()).toEqual(['trollface']);
  });

  it('shows a message when nothing matches', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.type(screen.getByRole('searchbox'), 'zzz');

    expect(screen.getByText(/no emoticons match/i)).toBeInTheDocument();
  });

  it('sorts by newest and name descending', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');
    const sort = screen.getByLabelText('Sort emoticons');

    await userEvent.selectOptions(sort, 'newest');
    expect(names()).toEqual(['trollface', 'HAHAH', 'wednesday']);

    await userEvent.selectOptions(sort, 'name-desc');
    expect(names()).toEqual(['wednesday', 'trollface', 'HAHAH']);
  });

  it('switches between grid and list view', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.click(screen.getByRole('button', { name: 'List view' }));

    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('list')).toHaveClass('emoticon-list--list');
  });

  it('adds an emoticon with a name suggested from the file', async () => {
    const created = { id: 9, name: 'Happy_Face', url: '/api/files/9', created_at: '2026-04-01T00:00:00Z' };
    vi.mocked(createEmoji).mockResolvedValue(created);
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');
    const file = makeFile('Happy Face.png');

    await userEvent.upload(screen.getByLabelText('Emoticon image file'), file);

    expect(screen.getByLabelText('Name')).toHaveValue('Happy_Face');
    await userEvent.click(screen.getByRole('button', { name: 'Add emoticon' }));

    expect(createEmoji).toHaveBeenCalledWith('Happy_Face', file);
    expect(await screen.findByText('Happy_Face')).toBeInTheDocument();
    expect(screen.getByText(/4 emoticons/)).toBeInTheDocument();
  });

  it('accepts a dropped file', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    fireEvent.drop(screen.getByRole('button', { name: /add emoticon/i }), {
      dataTransfer: { files: [makeFile('dropped.gif', 100, 'image/gif')] },
    });

    expect(screen.getByLabelText('Name')).toHaveValue('dropped');
  });

  it('shows a duplicate name error from the server and keeps the form', async () => {
    vi.mocked(createEmoji).mockRejectedValue(
      new ApiError(422, { message: 'Invalid', errors: { name: ['The name has already been taken.'] } }),
    );
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.upload(screen.getByLabelText('Emoticon image file'), makeFile('trollface.png'));
    await userEvent.click(screen.getByRole('button', { name: 'Add emoticon' }));

    expect(await screen.findByText('The name has already been taken.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('rejects images over 5 MB before uploading', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.upload(screen.getByLabelText('Emoticon image file'), makeFile('big.png', 6 * 1024 * 1024));

    expect(screen.getByRole('alert')).toHaveTextContent(/at most 5 MB/);
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  });

  it('cancels adding', async () => {
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.upload(screen.getByLabelText('Emoticon image file'), makeFile('x.png'));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(createEmoji).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  });

  it('replaces the image of an emoticon', async () => {
    const updated = { ...EMOJIS[1], url: '/api/files/20' };
    vi.mocked(replaceEmojiImage).mockResolvedValue(updated);
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.click(screen.getByRole('button', { name: 'Replace image of trollface' }));
    await userEvent.upload(screen.getByLabelText('Replacement image file'), makeFile('new.png'));

    expect(replaceEmojiImage).toHaveBeenCalledWith(2, expect.any(File));
    const card = screen.getByText('trollface').closest('li');
    await vi.waitFor(() => expect(card.querySelector('img')).toHaveAttribute('src', '/api/files/20'));
  });

  it('deletes an emoticon after confirmation', async () => {
    vi.mocked(deleteEmoji).mockResolvedValue(null);
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.click(screen.getByRole('button', { name: 'Delete trollface' }));

    expect(deleteEmoji).toHaveBeenCalledWith(2);
    expect(screen.queryByText('trollface')).not.toBeInTheDocument();
  });

  it('keeps the emoticon when deletion is cancelled', async () => {
    window.confirm.mockReturnValue(false);
    renderWithProviders(<EmoticonSettings />);
    await screen.findByText('trollface');

    await userEvent.click(screen.getByRole('button', { name: 'Delete trollface' }));

    expect(deleteEmoji).not.toHaveBeenCalled();
  });

  it('shows an error when loading fails', async () => {
    vi.mocked(fetchEmojis).mockRejectedValue(new ApiError(500, null));
    renderWithProviders(<EmoticonSettings />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load/i);
  });
});
