import { describe, expect, it, vi } from 'vitest';
import { currentSubscription, disablePush, enablePush, keyToBytes, notificationPermission, pushSupported } from '../../../src/features/notifications/pushClient';

function makeEnv({ permission = 'default', answer = 'granted', existing = null } = {}) {
  const created = { endpoint: 'https://push.example/new', toJSON: () => ({ endpoint: 'https://push.example/new' }), unsubscribe: vi.fn(async () => true) };
  const pushManager = { getSubscription: vi.fn(async () => existing), subscribe: vi.fn(async () => created) };
  const Notification = { permission, requestPermission: vi.fn(async () => answer) };
  return {
    created,
    pushManager,
    env: { navigator: { serviceWorker: { register: vi.fn(async () => ({ pushManager })) } }, PushManager: function PushManager() {}, Notification },
  };
}

describe('pushClient', () => {
  it('detects support and permission', () => {
    expect(pushSupported(makeEnv().env)).toBe(true);
    expect(pushSupported({ navigator: {}, Notification: {}, PushManager: {} })).toBe(false);
    expect(notificationPermission(makeEnv({ permission: 'granted' }).env)).toBe('granted');
    expect(notificationPermission({})).toBe('denied');
  });

  it('turns a URL-safe base64 key into bytes', () => {
    expect([...keyToBytes('AQID_-8')]).toEqual([1, 2, 3, 255, 239]);
  });

  it('asks for permission, subscribes with the key and saves the subscription', async () => {
    const { env, pushManager, created } = makeEnv();
    const save = vi.fn(async () => {});

    expect(await enablePush('AQID', env, save)).toBe(created);

    expect(env.navigator.serviceWorker.register).toHaveBeenCalledWith('/notifications-sw.js');
    expect(env.Notification.requestPermission).toHaveBeenCalled();
    expect(pushManager.subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: new Uint8Array([1, 2, 3]) });
    expect(save).toHaveBeenCalledWith({ endpoint: 'https://push.example/new' });
  });

  it('reuses an existing subscription without asking again', async () => {
    const existing = { toJSON: () => ({ endpoint: 'old' }) };
    const { env, pushManager } = makeEnv({ permission: 'granted', existing });
    const save = vi.fn(async () => {});

    await enablePush('AQID', env, save);

    expect(env.Notification.requestPermission).not.toHaveBeenCalled();
    expect(pushManager.subscribe).not.toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith({ endpoint: 'old' });
  });

  it('rejects when the user refuses', async () => {
    const { env, pushManager } = makeEnv({ answer: 'denied' });

    await expect(enablePush('AQID', env, vi.fn())).rejects.toMatchObject({ message: 'denied', permission: 'denied' });
    expect(pushManager.subscribe).not.toHaveBeenCalled();
  });

  it('unsubscribes and tells the server, even if the server call fails', async () => {
    const existing = { endpoint: 'https://push.example/old', unsubscribe: vi.fn(async () => true) };
    const { env } = makeEnv({ existing });
    const remove = vi.fn().mockRejectedValue(new Error('offline'));

    await disablePush(env, remove);

    expect(remove).toHaveBeenCalledWith('https://push.example/old');
    expect(existing.unsubscribe).toHaveBeenCalled();
  });

  it('does nothing to disable without a subscription or support', async () => {
    const remove = vi.fn();
    await disablePush(makeEnv().env, remove);
    expect(remove).not.toHaveBeenCalled();
    expect(await currentSubscription({ navigator: {} })).toBeNull();
  });
});
