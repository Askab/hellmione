import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../src/api/client';
import { channelAuthorizer, createEcho, userChannel } from '../../src/realtime/createEcho';

vi.mock('../../src/api/client', () => ({ api: { post: vi.fn() } }));

describe('createEcho', () => {
  beforeEach(() => {
    vi.mocked(api.post).mockReset();
  });

  it('configures Echo for Pusher with our authorizer', () => {
    class EchoClass {
      constructor(options) {
        this.options = options;
      }
    }
    const PusherClass = vi.fn();

    const echo = createEcho({ key: 'k', cluster: 'eu', auth_endpoint: '/broadcasting/auth' }, { EchoClass, PusherClass });

    expect(echo.options).toMatchObject({ broadcaster: 'pusher', key: 'k', cluster: 'eu', forceTLS: true, Pusher: PusherClass });
    expect(typeof echo.options.authorizer).toBe('function');
  });

  it('authorizes channels through the API client', async () => {
    vi.mocked(api.post).mockResolvedValue({ auth: 'signature' });
    const callback = vi.fn();

    channelAuthorizer('/broadcasting/auth')({ name: 'private-websocket.user.1' }).authorize('123.456', callback);
    await vi.waitFor(() => expect(callback).toHaveBeenCalled());

    expect(api.post).toHaveBeenCalledWith('/broadcasting/auth', {
      socket_id: '123.456',
      channel_name: 'private-websocket.user.1',
    });
    expect(callback).toHaveBeenCalledWith(null, { auth: 'signature' });
  });

  it('reports authorization errors to Pusher', async () => {
    const error = new Error('403');
    vi.mocked(api.post).mockRejectedValue(error);
    const callback = vi.fn();

    channelAuthorizer('/broadcasting/auth')({ name: 'private-x' }).authorize('1.2', callback);
    await vi.waitFor(() => expect(callback).toHaveBeenCalled());

    expect(callback).toHaveBeenCalledWith(error, null);
  });

  it('names the user channel like the backend', () => {
    expect(userChannel(7)).toBe('websocket.user.7');
  });
});
