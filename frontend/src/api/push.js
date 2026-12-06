import { api } from './client';

// Web push (see backend PushSubscriptionController)

// { public_key } – null when the server has no VAPID keys
export function fetchPushConfig() {
  return api.get('/api/push/config');
}

// `subscription`: PushSubscription.toJSON() ({ endpoint, keys: { p256dh, auth } })
export function savePushSubscription(subscription) {
  return api.post('/api/push-subscription', subscription);
}

export function deletePushSubscription(endpoint) {
  return api.delete(`/api/push-subscription?endpoint=${encodeURIComponent(endpoint)}`);
}
