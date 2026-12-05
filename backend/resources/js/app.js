//import.meta.glob('./**/*.js', { eager: true });
import Pusher from 'pusher-js';
import Echo from 'laravel-echo';
import axios from 'axios';

window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

window.Pusher = Pusher;

//Pusher.logToConsole = true;

window.Echo = new Echo({
    broadcaster: 'pusher',
    key: import.meta.env.VITE_PUSHER_APP_KEY,
    cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER,
    wsHost: import.meta.env.VITE_PUSHER_HOST ?? undefined, // opcionális, ha saját Pusher host
    wsPort: import.meta.env.VITE_PUSHER_PORT ?? 80,
    wssPort: import.meta.env.VITE_PUSHER_PORT ?? 443,
    forceTLS: import.meta.env.VITE_PUSHER_FORCE_TLS === 'true' || true,
    encrypted: true,
    authEndpoint: '/broadcasting/auth', // private / presence channel auth
    auth: {
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            // ide tehetsz további fejléceket, pl JWT
        }
    },
    // Ha egyszerre több transportot szeretnél:
    enabledTransports: ['ws', 'wss'],
    // debug:
    logToConsole: true
});

window.Pusher = new Pusher('491bbd2501795c707d8a', {
    cluster: 'eu',
    authEndpoint: '/broadcasting/auth',
    forceTLS: true,
    auth: {
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
        },
        // EZ A KULCS: Engedélyezzük a credential-öket (cookie-kat)
        params: {},
        transport: 'ajax',
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
    },
    // Ha külön porton vagy IP-n futsz, ez segíthet:
    userAuthentication: {
        transport: 'ajax',
        headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') }
    }
});