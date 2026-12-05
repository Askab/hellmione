self.addEventListener('push', function(event) {

    // 1. Megkeressük az összes nyitott ablakot/fület, ami ehhez az oldalhoz tartozik
    const checkClients = clients.matchAll({ type: 'window', includeUncontrolled: true })
        .then(function(windowClients) {

            let isChatActiveAndFocused = false;

            // Végigmegyünk a nyitott füleken
            for (let i = 0; i < windowClients.length; i++) {

                const client = windowClients[i];

                if (client.focused) {
                    isChatActiveAndFocused = true;
                    break;
                }
            }

            if (isChatActiveAndFocused) {
                return null; 
            }

            //Default data
            let data = { title: 'New message', body: 'Someone sent you a message...' };

            if (event.data) {
                try {
                    data = event.data.json();
                } catch (e) {
                    data = { title: 'New message', body: event.data.text() };
                }
            }

            const options = {
                body: data.body,
                icon: '/favicon-32x32.png',
                badge: '/favicon-32x32.png',
                vibrate: [100, 50, 100],
                data: {
                    url: data.data.url
                }
            };

            return self.registration.showNotification(data.title, options);
        });

    // Megvárjuk, amíg a fenti kliens-ellenőrzés és az esetleges értesítés lefut
    event.waitUntil(checkClients);
});

self.addEventListener('notificationclick', function(event) {
    event.notification.close();

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(windowClients) {
            for (let i = 0; i < windowClients.length; i++) {
                let client = windowClients[i];
                if (client.url.includes(event.notification.data.url) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(event.notification.data.url);
            }
        })
    );
});