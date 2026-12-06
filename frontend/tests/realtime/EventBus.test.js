import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../src/realtime/EventBus';

describe('EventBus', () => {
  it('delivers events to subscribers of that type only', () => {
    const bus = new EventBus();
    const onNew = vi.fn();
    const onEdited = vi.fn();
    bus.on('message.new', onNew);
    bus.on('message.edited', onEdited);

    bus.emit('message.new', { id: 1 });

    expect(onNew).toHaveBeenCalledWith({ id: 1 });
    expect(onEdited).not.toHaveBeenCalled();
  });

  it('unsubscribes with the returned function', () => {
    const bus = new EventBus();
    const handler = vi.fn();
    const off = bus.on('x', handler);

    off();
    bus.emit('x');

    expect(handler).not.toHaveBeenCalled();
  });

  it('keeps delivering when a handler throws', () => {
    const bus = new EventBus();
    const second = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    bus.on('x', () => {
      throw new Error('boom');
    });
    bus.on('x', second);

    bus.emit('x', 1);

    expect(second).toHaveBeenCalledWith(1);
  });
});
