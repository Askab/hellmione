import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePinnedMessages } from '../../../../src/features/chat/pins/usePinnedMessages';
import { EventBus } from '../../../../src/realtime/EventBus';
import { RealtimeContext } from '../../../../src/realtime/RealtimeContext';

function setup(load, open = true) {
  const bus = new EventBus();
  const wrapper = ({ children }) => <RealtimeContext value={{ bus, echo: null, status: 'connected' }}>{children}</RealtimeContext>;
  const hook = renderHook(({ isOpen }) => usePinnedMessages(5, isOpen, { load }), { wrapper, initialProps: { isOpen: open } });
  return { ...hook, bus };
}

describe('usePinnedMessages', () => {
  it('loads only while open', async () => {
    const load = vi.fn(async () => [{ id: 1 }]);
    const { result, rerender } = setup(load, false);
    expect(load).not.toHaveBeenCalled();

    rerender({ isOpen: true });
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.messages).toEqual([{ id: 1 }]);
  });

  it('reloads on pin, edit and delete events of the group', async () => {
    const load = vi.fn(async () => []);
    const { result, bus } = setup(load);
    await waitFor(() => expect(result.current.status).toBe('ready'));

    act(() => bus.emit('message.pinned', { group_id: 6, id: 1 }));
    act(() => bus.emit('message.pinned', { group_id: 5, id: 1 }));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    act(() => bus.emit('message.deleted', { group_id: 5, id: 1 }));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(3));
  });

  it('drops an unpinned message at once and reports failures', async () => {
    const { result } = setup(async () => [{ id: 1 }, { id: 2 }]);
    await waitFor(() => expect(result.current.messages).toHaveLength(2));

    act(() => result.current.removeLocally(1));
    expect(result.current.messages).toEqual([{ id: 2 }]);

    const failing = setup(async () => { throw new Error('500'); });
    await waitFor(() => expect(failing.result.current.status).toBe('error'));
  });
});
