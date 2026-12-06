import { deletePushSubscription, savePushSubscription } from '../../api/push';

// Desktop notifications of this device: the service worker (public/notifications-sw.js) and the
// browser's push subscription, kept in sync with the server. `env` makes it testable.

const SERVICE_WORKER = '/notifications-sw.js';

const defaultEnv = () => ({ navigator: globalThis.navigator, Notification: globalThis.Notification, PushManager: globalThis.PushManager });

export function pushSupported(env = defaultEnv()) {
  return Boolean(env.navigator?.serviceWorker && env.PushManager && env.Notification);
}

export function notificationPermission(env = defaultEnv()) {
  return env.Notification?.permission ?? 'denied';
}

// VAPID keys are URL-safe base64; the browser wants bytes
export function keyToBytes(base64) {
  const padded = `${base64}${'='.repeat((4 - (base64.length % 4)) % 4)}`.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

async function registration(env) {
  return env.navigator.serviceWorker.register(SERVICE_WORKER);
}

export async function currentSubscription(env = defaultEnv()) {
  if (!pushSupported(env)) return null;
  const reg = await registration(env);
  return reg.pushManager.getSubscription();
}

/**
 * Asks for permission (if needed), subscribes and tells the server.
 * Rejects with Error('denied') when the user refuses.
 */
export async function enablePush(publicKey, env = defaultEnv(), save = savePushSubscription) {
  const permission = env.Notification.permission === 'granted' ? 'granted' : await env.Notification.requestPermission();
  if (permission !== 'granted') throw Object.assign(new Error('denied'), { permission });

  const reg = await registration(env);
  const subscription =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(publicKey) }));
  await save(subscription.toJSON());
  return subscription;
}

export async function disablePush(env = defaultEnv(), remove = deletePushSubscription) {
  const subscription = await currentSubscription(env);
  if (!subscription) return;
  await remove(subscription.endpoint).catch(() => {});
  await subscription.unsubscribe();
}
