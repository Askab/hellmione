import { describe, expect, it } from 'vitest';
import { titleFor, unreadSummary } from '../../../src/features/notifications/unreadSummary';

const chat = (unread, extra = {}) => ({ type: 'conversation', unread_count: unread, unread_mentions_count: 0, muted: false, ...extra });
const group = (unread, mentions = 0, extra = {}) => ({ type: 'group', unread_count: unread, unread_mentions_count: mentions, muted: false, ...extra });

describe('unreadSummary', () => {
  it('is empty without groups or unread messages', () => {
    expect(unreadSummary()).toEqual({ count: 0, dot: false });
    expect(unreadSummary([chat(0), group(0)])).toEqual({ count: 0, dot: false });
  });

  it('counts every unread private message and group mentions', () => {
    expect(unreadSummary([chat(2), chat(1), group(5, 2)])).toEqual({ count: 5, dot: false });
  });

  it('shows only a dot for plain unread group messages', () => {
    expect(unreadSummary([group(4)])).toEqual({ count: 0, dot: true });
  });

  it('muted conversations count only mentions and never make a dot', () => {
    expect(unreadSummary([chat(3, { muted: true }), group(9, 0, { muted: true })])).toEqual({ count: 0, dot: false });
    expect(unreadSummary([chat(3, { muted: true, unread_mentions_count: 1 }), group(9, 2, { muted: true })])).toEqual({ count: 3, dot: false });
  });

  it('treats missing counts as zero', () => {
    expect(unreadSummary([{ type: 'group' }, { type: 'conversation' }])).toEqual({ count: 0, dot: false });
  });
});

describe('titleFor', () => {
  it('prefixes the count, a dot or nothing', () => {
    expect(titleFor({ count: 3, dot: false })).toBe('(3) Hellmione');
    expect(titleFor({ count: 0, dot: true })).toBe('• Hellmione');
    expect(titleFor({ count: 0, dot: false })).toBe('Hellmione');
    expect(titleFor({ count: 1, dot: false }, 'X')).toBe('(1) X');
  });
});
