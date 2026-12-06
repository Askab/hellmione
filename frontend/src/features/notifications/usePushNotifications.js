import { useCallback, useEffect, useState } from 'react';
import { fetchPushConfig, savePushSubscription } from '../../api/push';
import { currentSubscription, disablePush, enablePush, notificationPermission, pushSupported } from './pushClient';

/**
 * Desktop notifications of this device: { status: 'loading'|'unsupported'|'unavailable'|'ready',
 * permission, subscribed, busy, error, enable(), disable() }.
 * 'unavailable': the server has no push keys. An existing subscription is re-sent to the server
 * (it may have been dropped there).
 */
export function usePushNotifications({ client = { pushSupported, notificationPermission, currentSubscription, enablePush, disablePush }, loadConfig = fetchPushConfig } = {}) {
  const [state, setState] = useState(() => ({
    status: client.pushSupported() ? 'loading' : 'unsupported',
    permission: 'default',
    subscribed: false,
    busy: false,
    error: '',
    publicKey: null,
  }));

  useEffect(() => {
    if (state.status === 'unsupported') return undefined;
    let cancelled = false;
    Promise.all([loadConfig().catch(() => ({ public_key: null })), client.currentSubscription().catch(() => null)]).then(([config, subscription]) => {
      if (cancelled) return;
      if (subscription) savePushSubscription(subscription.toJSON()).catch(() => {});
      setState((current) => ({
        ...current,
        status: config.public_key ? 'ready' : 'unavailable',
        publicKey: config.public_key,
        permission: client.notificationPermission(),
        subscribed: Boolean(subscription),
      }));
    });
    return () => {
      cancelled = true;
    };
    // Only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = useCallback(
    async (action, subscribed) => {
      setState((current) => ({ ...current, busy: true, error: '' }));
      try {
        await action();
        setState((current) => ({ ...current, busy: false, subscribed, permission: client.notificationPermission() }));
        return true;
      } catch (error) {
        const denied = error?.permission === 'denied' || error?.message === 'denied';
        setState((current) => ({
          ...current,
          busy: false,
          permission: client.notificationPermission(),
          error: denied ? 'Notifications are blocked for this site in your browser.' : 'Could not change the notifications. Please try again.',
        }));
        return false;
      }
    },
    [client],
  );

  const enable = useCallback(() => run(() => client.enablePush(state.publicKey), true), [run, client, state.publicKey]);
  const disable = useCallback(() => run(() => client.disablePush(), false), [run, client]);

  return { ...state, enable, disable };
}
