import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savePushSubscription } from '../../../src/api/push';
import { usePushNotifications } from '../../../src/features/notifications/usePushNotifications';

vi.mock('../../../src/api/push');

function makeClient(overrides = {}) {
  return {
    pushSupported: () => true,
    notificationPermission: vi.fn(() => 'default'),
    currentSubscription: vi.fn(async () => null),
    enablePush: vi.fn(async () => ({})),
    disablePush: vi.fn(async () => {}),
    ...overrides,
  };
}

const loadConfig = (key = 'KEY') => vi.fn(async () => ({ public_key: key }));

describe('usePushNotifications', () => {
  beforeEach(() => {
    vi.mocked(savePushSubscription).mockResolvedValue(null);
  });

  it('is unsupported without push in the browser and loads nothing', () => {
    const config = loadConfig();
    const { result } = renderHook(() => usePushNotifications({ client: makeClient({ pushSupported: () => false }), loadConfig: config }));

    expect(result.current.status).toBe('unsupported');
    expect(config).not.toHaveBeenCalled();
  });

  it('is ready when the server has a key', async () => {
    const { result } = renderHook(() => usePushNotifications({ client: makeClient(), loadConfig: loadConfig() }));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current).toMatchObject({ publicKey: 'KEY', subscribed: false, permission: 'default' });
  });

  it('is unavailable without a server key or when the config fails', async () => {
    const { result } = renderHook(() => usePushNotifications({ client: makeClient(), loadConfig: loadConfig(null) }));
    await waitFor(() => expect(result.current.status).toBe('unavailable'));

    const failing = renderHook(() => usePushNotifications({ client: makeClient(), loadConfig: vi.fn().mockRejectedValue(new Error('x')) }));
    await waitFor(() => expect(failing.result.current.status).toBe('unavailable'));
  });

  it('re-sends an existing subscription to the server', async () => {
    const subscription = { toJSON: () => ({ endpoint: 'e' }) };
    const client = makeClient({ currentSubscription: vi.fn(async () => subscription), notificationPermission: () => 'granted' });
    const { result } = renderHook(() => usePushNotifications({ client, loadConfig: loadConfig() }));

    await waitFor(() => expect(result.current.subscribed).toBe(true));
    expect(savePushSubscription).toHaveBeenCalledWith({ endpoint: 'e' });
  });

  it('enables with the public key and disables', async () => {
    const client = makeClient();
    const { result } = renderHook(() => usePushNotifications({ client, loadConfig: loadConfig() }));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    client.notificationPermission.mockReturnValue('granted');
    await act(() => result.current.enable());
    expect(client.enablePush).toHaveBeenCalledWith('KEY');
    expect(result.current).toMatchObject({ subscribed: true, permission: 'granted', busy: false, error: '' });

    await act(() => result.current.disable());
    expect(client.disablePush).toHaveBeenCalled();
    expect(result.current.subscribed).toBe(false);
  });

  it('explains a refusal and other failures', async () => {
    const client = makeClient({ enablePush: vi.fn().mockRejectedValue(Object.assign(new Error('denied'), { permission: 'denied' })) });
    const { result } = renderHook(() => usePushNotifications({ client, loadConfig: loadConfig() }));
    await waitFor(() => expect(result.current.status).toBe('ready'));

    client.notificationPermission.mockReturnValue('denied');
    let ok;
    await act(async () => {
      ok = await result.current.enable();
    });
    expect(ok).toBe(false);
    expect(result.current).toMatchObject({ subscribed: false, permission: 'denied' });
    expect(result.current.error).toMatch(/blocked/);

    client.disablePush.mockRejectedValue(new Error('offline'));
    client.notificationPermission.mockReturnValue('default');
    await act(() => result.current.disable());
    expect(result.current.error).toMatch(/try again/);
  });
});
