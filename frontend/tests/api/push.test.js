import { describe, expect, it, vi } from 'vitest';
import { api } from '../../src/api/client';
import { deletePushSubscription, fetchPushConfig, savePushSubscription } from '../../src/api/push';

vi.mock('../../src/api/client', () => ({ api: { get: vi.fn(async () => ({})), post: vi.fn(async () => null), delete: vi.fn(async () => null) } }));

describe('push api', () => {
  it('loads the public key', async () => {
    await fetchPushConfig();
    expect(api.get).toHaveBeenCalledWith('/api/push/config');
  });

  it('saves a subscription as it is', async () => {
    const subscription = { endpoint: 'https://push.example/abc', keys: { p256dh: 'p', auth: 'a' } };
    await savePushSubscription(subscription);
    expect(api.post).toHaveBeenCalledWith('/api/push-subscription', subscription);
  });

  it('deletes by endpoint, encoded as a query parameter', async () => {
    await deletePushSubscription('https://push.example/a?b=c&d');
    expect(api.delete).toHaveBeenCalledWith('/api/push-subscription?endpoint=https%3A%2F%2Fpush.example%2Fa%3Fb%3Dc%26d');
  });
});
