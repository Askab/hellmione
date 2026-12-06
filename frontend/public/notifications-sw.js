// Web push service worker: shows new-message notifications while no Hellmione tab is focused,
// and opens (or focuses) the conversation when a notification is clicked.

const DEFAULT_NOTIFICATION = { title: 'New message', body: 'Someone sent you a message...' };

// Only open pages of this app (the URL comes from the push payload)
function sameOriginUrl(url) {
  try {
    const target = new URL(url, self.location.origin);
    return target.origin === self.location.origin ? target.href : self.location.origin;
  } catch {
    return self.location.origin;
  }
}

function readPayload(event) {
  if (!event.data) return DEFAULT_NOTIFICATION;
  try {
    return event.data.json();
  } catch {
    return { ...DEFAULT_NOTIFICATION, body: event.data.text() };
  }
}

self.addEventListener('push', (event) => {
  const show = clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
    // The user is looking at the app: the chat shows the message already
    if (windowClients.some((client) => client.focused)) return null;

    const data = readPayload(event);

    return self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon ?? '/favicon-32x32.png',
      badge: data.badge ?? '/favicon-32x32.png',
      // One per conversation: a newer message replaces the older notification (and alerts again)
      tag: data.tag,
      renotify: Boolean(data.tag && data.renotify),
      vibrate: [100, 50, 100],
      data: { url: sameOriginUrl(data.data?.url ?? '/') },
    });
  });

  event.waitUntil(show);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? self.location.origin;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      const existing = windowClients.find((client) => client.url === url && 'focus' in client);
      if (existing) return existing.focus();
      return clients.openWindow ? clients.openWindow(url) : null;
    }),
  );
});
