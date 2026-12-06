import { describe, expect, it } from 'vitest';
import { formatRelativeShort } from '../../src/utils/time';

const NOW = new Date('2026-12-05T12:00:00Z').getTime();
const ago = (seconds) => new Date(NOW - seconds * 1000).toISOString();

describe('formatRelativeShort', () => {
  it.each([
    [10, 'now'],
    [120, '2m'],
    [3 * 3600, '3h'],
    [2 * 86400, '2d'],
    [5 * 30 * 86400, '5mo'],
    [400 * 86400, '1y'],
  ])('%i seconds ago → %s', (seconds, expected) => {
    expect(formatRelativeShort(ago(seconds), NOW)).toBe(expected);
  });

  it('handles missing and future dates', () => {
    expect(formatRelativeShort(null, NOW)).toBe('');
    expect(formatRelativeShort(new Date(NOW + 60000).toISOString(), NOW)).toBe('now');
  });
});
