import { describe, expect, it } from 'vitest';
import { findByShortcode, searchEmojis, toCustomEmoji, withSkinTone } from '../../../src/components/emoji/emojiData';
import { FIXTURE_CUSTOM, fixtureIndex } from '../../../src/components/emoji/emojiFixture';

describe('emoji data', () => {
  const index = fixtureIndex();

  it('builds the index without skin tone components, in order', () => {
    expect(index.emojis.map((emoji) => emoji.id)).toEqual(['1F602', '1F44D', '1F431', '1F1ED-1F1FA']);
  });

  it('merges shortcode sets with the first set first', () => {
    expect(index.byId.get('1F44D').shortcodes).toEqual(['thumbsup', '+1']);
    expect(index.byShortcode.get('+1').unicode).toBe('👍');
  });

  it('falls back to the label for emoji without shortcodes', () => {
    expect(index.byId.get('1F1ED-1F1FA').shortcodes).toEqual(['flag_hungary']);
  });

  it('applies a skin tone when the emoji has one', () => {
    const thumbs = index.byId.get('1F44D');
    expect(withSkinTone(thumbs, 0).unicode).toBe('👍');
    expect(withSkinTone(thumbs, 3).unicode).toBe('👍🏽');
    expect(withSkinTone(index.byId.get('1F431'), 3).unicode).toBe('🐱');
  });

  it('picks only single-tone variants for multi-person emoji', () => {
    const handshake = {
      unicode: '🫱‍🫲',
      skins: [
        { hexcode: '1FAF1-1F3FB-200D-1FAF2-1F3FC', unicode: 'mixed' },
        { hexcode: '1FAF1-1F3FC-200D-1FAF2-1F3FC', unicode: 'medium-light' },
      ],
    };
    expect(withSkinTone(handshake, 2).unicode).toBe('medium-light');
  });

  it('searches by shortcode, label and tags, best matches first', () => {
    expect(searchEmojis(index, [], 'thumbs').map((emoji) => emoji.id)).toEqual(['1F44D']);
    expect(searchEmojis(index, [], ':+1:').map((emoji) => emoji.id)).toEqual(['1F44D']);
    expect(searchEmojis(index, [], 'pet').map((emoji) => emoji.id)).toEqual(['1F431']);
    expect(searchEmojis(index, [], 'tears').map((emoji) => emoji.id)).toEqual(['1F602']);
    expect(searchEmojis(index, [], '  ')).toEqual([]);
  });

  it('lists custom emoticons first on equal rank and limits results', () => {
    expect(searchEmojis(index, FIXTURE_CUSTOM, 'joy').map((emoji) => emoji.id)).toEqual(['custom:2', '1F602']);
    expect(searchEmojis(index, FIXTURE_CUSTOM, 'o', 2)).toHaveLength(2);
  });

  it('searches custom emoticons before the data is loaded', () => {
    expect(searchEmojis(null, FIXTURE_CUSTOM, 'troll').map((emoji) => emoji.id)).toEqual(['custom:1']);
  });

  it('finds exact shortcodes, custom names first', () => {
    expect(findByShortcode(index, FIXTURE_CUSTOM, 'JOY').id).toBe('custom:2');
    expect(findByShortcode(index, [], 'joy').id).toBe('1F602');
    expect(findByShortcode(index, [], 'jo')).toBeNull();
  });

  it('maps server emoticons to the picker shape', () => {
    expect(toCustomEmoji({ id: 4, name: 'wednesday', url: '/api/files/9' })).toEqual({
      id: 'custom:4',
      custom: true,
      label: 'wednesday',
      url: '/api/files/9',
      shortcodes: ['wednesday'],
    });
  });
});
