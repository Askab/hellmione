import { describe, expect, it } from 'vitest';
import { isOwner, mutedLabel } from '../../../src/features/groups/groupOptions';

describe('groupOptions', () => {
  it('tells who owns a group (private chats have no owner)', () => {
    expect(isOwner({ type: 'group', owner_id: 1 }, 1)).toBe(true);
    expect(isOwner({ type: 'group', owner_id: 2 }, 1)).toBe(false);
    expect(isOwner({ type: 'conversation', owner_id: null }, 1)).toBe(false);
  });

  it('describes how long a conversation is muted', () => {
    const now = new Date('2026-12-09T10:00:00');
    expect(mutedLabel('2999-12-31T23:59:59Z', now)).toBe('Muted until you turn it back on');
    expect(mutedLabel('2026-12-09T18:30:00', now)).toMatch(/^Muted until \d/);
    expect(mutedLabel(null, now)).toBe('');
  });
});
