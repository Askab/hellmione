import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { api } from '../api/client';

// Private/presence channels are authorized through our API client, so the request
// carries the session cookie and the XSRF header like every other SPA request.
export function channelAuthorizer(authEndpoint) {
  return (channel) => ({
    authorize(socketId, callback) {
      api
        .post(authEndpoint, { socket_id: socketId, channel_name: channel.name })
        .then((data) => callback(null, data))
        .catch((error) => callback(error, null));
    },
  });
}

// `config` comes from GET /api/realtime/config.
export function createEcho(config, { EchoClass = Echo, PusherClass = Pusher } = {}) {
  return new EchoClass({
    broadcaster: 'pusher',
    key: config.key,
    cluster: config.cluster,
    forceTLS: true,
    Pusher: PusherClass,
    authorizer: channelAuthorizer(config.auth_endpoint),
  });
}

// Name of the user's private channel (see backend routes/channels.php)
export const userChannel = (userId) => `websocket.user.${userId}`;

// Event name of App\Events\PrivateWebsocket (leading dot = custom broadcastAs name)
export const USER_EVENT = '.websocket.user.event';
