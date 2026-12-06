import { afterEach, describe, expect, it, vi } from 'vitest';
import { addRecentEmoji, getRecentEmojiIds, getSkinTone, setSkinTone } from '../../../src/components/emoji/emojiPrefs';

describe('emoji preferences', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('keeps recently used emoji newest first without duplicates', () => {
    addRecentEmoji('1F602');
    addRecentEmoji('custom:1');
    addRecentEmoji('1F602');

    expect(getRecentEmojiIds()).toEqual(['1F602', 'custom:1']);
  });

  it('keeps at most 27 recent emoji', () => {
    for (let i = 0; i < 30; i++) addRecentEmoji(`e${i}`);

    expect(getRecentEmojiIds()).toHaveLength(27);
    expect(getRecentEmojiIds()[0]).toBe('e29');
  });

  it('stores the skin tone and ignores invalid values', () => {
    expect(getSkinTone()).toBe(0);
    setSkinTone(4);
    expect(getSkinTone()).toBe(4);

    window.localStorage.setItem('hellmione.emoji.skinTone', '9');
    expect(getSkinTone()).toBe(0);
  });

  it('survives broken or unavailable storage', () => {
    window.localStorage.setItem('hellmione.emoji.recent', '{not json');
    expect(getRecentEmojiIds()).toEqual([]);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => addRecentEmoji('1F602')).not.toThrow();
  });
});
