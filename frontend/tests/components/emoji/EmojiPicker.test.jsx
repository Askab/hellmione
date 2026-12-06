import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EmojiPicker from '../../../src/components/emoji/EmojiPicker';
import { FIXTURE_CUSTOM, fixtureIndex } from '../../../src/components/emoji/emojiFixture';

vi.mock('../../../src/components/emoji/emojiData', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEmojiData: () => Promise.resolve(fixtureIndex()),
}));

function renderPicker(props = {}) {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  render(
    <div>
      <button type="button">outside</button>
      <EmojiPicker customEmojis={FIXTURE_CUSTOM} onSelect={onSelect} onClose={onClose} {...props} />
    </div>,
  );
  return { onSelect, onClose };
}

const emojiButton = (code) => screen.getByRole('button', { name: code });

describe('EmojiPicker', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => window.localStorage.clear());

  it('shows server emoticons and the unicode categories', async () => {
    renderPicker();

    expect(await screen.findByRole('heading', { name: 'Server' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Smileys & People' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Animals & Nature' })).toBeInTheDocument();
    expect(emojiButton(':trollface:').querySelector('img')).toHaveAttribute('src', '/api/files/2');
    expect(screen.getByRole('navigation', { name: 'Emoji categories' })).toBeInTheDocument();
  });

  it('focuses the search box and filters by name', async () => {
    renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    expect(screen.getByRole('searchbox')).toHaveFocus();
    await userEvent.type(screen.getByRole('searchbox'), 'cat');

    expect(screen.getByRole('heading', { name: 'Search results' })).toBeInTheDocument();
    expect(emojiButton(':cat:')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: ':joy:' })).not.toBeInTheDocument();
  });

  it('shows a message when nothing matches', async () => {
    renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    await userEvent.type(screen.getByRole('searchbox'), 'zzzz');

    expect(screen.getByText('No emoji found.')).toBeInTheDocument();
  });

  it('selects an emoji with the chosen skin tone and remembers both', async () => {
    const { onSelect } = renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    await userEvent.click(screen.getByRole('button', { name: /skin tone/i }));
    await userEvent.click(screen.getByRole('button', { name: 'Medium' }));
    await userEvent.click(emojiButton(':thumbsup:'));

    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: '1F44D', unicode: '👍🏽' }));
    expect(window.localStorage.getItem('hellmione.emoji.skinTone')).toBe('3');
    expect(JSON.parse(window.localStorage.getItem('hellmione.emoji.recent'))).toEqual(['1F44D']);
  });

  it('lists recently used emoji first', async () => {
    window.localStorage.setItem('hellmione.emoji.recent', JSON.stringify(['1F431', 'custom:1']));
    renderPicker();

    const recent = await screen.findByRole('region', { name: 'Recently used' });
    expect(within(recent).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      ':cat:',
      ':trollface:',
    ]);
  });

  it('selects custom emoticons as they are', async () => {
    const { onSelect } = renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    await userEvent.click(emojiButton(':trollface:'));

    expect(onSelect).toHaveBeenCalledWith(FIXTURE_CUSTOM[0]);
  });

  it('shows the hovered emoji in the preview bar', async () => {
    renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    fireEvent.mouseEnter(emojiButton(':cat:'));

    expect(screen.getByText(':cat:', { selector: '.emoji-picker__preview span' })).toBeInTheDocument();
  });

  it('picks the first search result with Enter', async () => {
    const { onSelect } = renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    await userEvent.type(screen.getByRole('searchbox'), 'troll{Enter}');

    expect(onSelect).toHaveBeenCalledWith(FIXTURE_CUSTOM[0]);
  });

  it('moves through the grid with the arrow keys', async () => {
    renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    await userEvent.keyboard('{ArrowDown}');
    expect(emojiButton(':trollface:')).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getAllByRole('button', { name: ':joy:' })[0]).toHaveFocus();

    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('searchbox')).toHaveFocus();
  });

  it('closes with Escape and on outside clicks', async () => {
    const { onClose } = renderPicker();
    await screen.findByRole('heading', { name: 'Server' });

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByRole('button', { name: 'outside' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('hides the server section without custom emoticons', async () => {
    renderPicker({ customEmojis: [] });

    await screen.findByRole('heading', { name: 'Smileys & People' });
    expect(screen.queryByRole('heading', { name: 'Server' })).not.toBeInTheDocument();
  });
});
