import { buildEmojiIndex } from './emojiData';

// A tiny emojibase-like data set for tests
export const FIXTURE_COMPACT = [
  { hexcode: '1F602', label: 'face with tears of joy', unicode: '😂', group: 0, order: 1, tags: ['laugh'] },
  {
    hexcode: '1F44D',
    label: 'thumbs up',
    unicode: '👍',
    group: 1,
    order: 2,
    tags: ['like'],
    skins: [
      { hexcode: '1F44D-1F3FB', unicode: '👍🏻' },
      { hexcode: '1F44D-1F3FC', unicode: '👍🏼' },
      { hexcode: '1F44D-1F3FD', unicode: '👍🏽' },
      { hexcode: '1F44D-1F3FE', unicode: '👍🏾' },
      { hexcode: '1F44D-1F3FF', unicode: '👍🏿' },
    ],
  },
  { hexcode: '1F3FB', label: 'light skin tone', unicode: '🏻', group: 2, order: 3 },
  { hexcode: '1F431', label: 'cat face', unicode: '🐱', group: 3, order: 4, tags: ['pet'] },
  { hexcode: '1F1ED-1F1FA', label: 'flag: Hungary', unicode: '🇭🇺', group: 9, order: 5 },
];

export const FIXTURE_PRIMARY = { '1F602': 'joy', '1F44D': ['thumbsup'], '1F431': 'cat' };
export const FIXTURE_ALIASES = { '1F44D': ['+1', 'thumbsup'] };

export function fixtureIndex() {
  return buildEmojiIndex(FIXTURE_COMPACT, FIXTURE_PRIMARY, FIXTURE_ALIASES);
}

export const FIXTURE_CUSTOM = [
  { id: 'custom:1', custom: true, label: 'trollface', url: '/api/files/2', shortcodes: ['trollface'] },
  { id: 'custom:2', custom: true, label: 'joy', url: '/api/files/3', shortcodes: ['joy'] },
];
