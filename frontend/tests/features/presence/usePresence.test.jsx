import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HEARTBEAT_MS, usePresence } from '../../../src/features/presence/usePresence';

describe('usePresence', () => {
  afterEach(() => vi.useRealTimers());

  it('sends heartbeats with one tab id: now, every 30 s, when visible again and online again', () => {
    vi.useFakeTimers();
    const heartbeat = vi.fn(async () => null);
    renderHook(() => usePresence(true, { heartbeat, leave: vi.fn(async () => null) }));

    expect(heartbeat).toHaveBeenCalledTimes(1);
    const tabId = heartbeat.mock.calls[0][0];
    expect(tabId).toMatch(/^[A-Za-z0-9-]+$/);

    act(() => vi.advanceTimersByTime(HEARTBEAT_MS));
    expect(heartbeat).toHaveBeenCalledTimes(2);

    act(() => document.dispatchEvent(new Event('visibilitychange')));
    act(() => window.dispatchEvent(new Event('online')));
    expect(heartbeat).toHaveBeenCalledTimes(4);
    expect(new Set(heartbeat.mock.calls.map(([id]) => id))).toEqual(new Set([tabId]));
  });

  it('says goodbye when the tab closes or the app unmounts', () => {
    const heartbeat = vi.fn(async () => null);
    const leave = vi.fn(async () => null);
    const { unmount } = renderHook(() => usePresence(true, { heartbeat, leave }));

    act(() => window.dispatchEvent(new Event('pagehide')));
    expect(leave).toHaveBeenCalledWith(heartbeat.mock.calls[0][0]);

    unmount();
    expect(leave).toHaveBeenCalledTimes(2);
  });

  it('does nothing when disabled and survives network errors', () => {
    const heartbeat = vi.fn(async () => { throw new Error('offline'); });
    renderHook(() => usePresence(false, { heartbeat, leave: vi.fn() }));
    expect(heartbeat).not.toHaveBeenCalled();

    renderHook(() => usePresence(true, { heartbeat, leave: vi.fn(async () => null) }));
    expect(heartbeat).toHaveBeenCalledTimes(1);
  });
});
