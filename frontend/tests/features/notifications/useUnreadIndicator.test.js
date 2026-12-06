import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useUnreadIndicator } from '../../../src/features/notifications/useUnreadIndicator';

const setBadge = () => vi.fn(async () => {});

describe('useUnreadIndicator', () => {
  it('shows the count in the title and the favicon', () => {
    const badge = setBadge();
    renderHook(() => useUnreadIndicator([{ type: 'conversation', unread_count: 2 }], { setBadge: badge }));

    expect(document.title).toBe('(2) Hellmione');
    expect(badge).toHaveBeenLastCalledWith({ count: 2, dot: false });
  });

  it('follows changes and resets on unmount', () => {
    const badge = setBadge();
    const { rerender, unmount } = renderHook(({ groups }) => useUnreadIndicator(groups, { setBadge: badge }), {
      initialProps: { groups: [{ type: 'group', unread_count: 1 }] },
    });
    expect(document.title).toBe('• Hellmione');

    rerender({ groups: [{ type: 'group', unread_count: 0 }] });
    expect(document.title).toBe('Hellmione');
    expect(badge).toHaveBeenLastCalledWith({ count: 0, dot: false });

    rerender({ groups: [{ type: 'group', unread_count: 3, unread_mentions_count: 1 }] });
    expect(document.title).toBe('(1) Hellmione');

    unmount();
    expect(document.title).toBe('Hellmione');
    expect(badge).toHaveBeenLastCalledWith({ count: 0, dot: false });
  });

  it('does not redraw while the numbers stay the same', () => {
    const badge = setBadge();
    const { rerender } = renderHook(({ groups }) => useUnreadIndicator(groups, { setBadge: badge }), {
      initialProps: { groups: [{ type: 'conversation', unread_count: 1 }] },
    });
    rerender({ groups: [{ type: 'conversation', unread_count: 1, name: 'renamed' }] });

    expect(badge).toHaveBeenCalledTimes(1);
  });
});
