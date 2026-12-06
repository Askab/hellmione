# Deploying Hellmione

One domain serves both parts (Sanctum cookie auth needs the SPA and the API on the same site):

| Path                                       | Served by                                  |
|--------------------------------------------|--------------------------------------------|
| `/api/*`, `/sanctum/*`, `/broadcasting/*`, `/up` | Laravel (`backend/`, FrankenPHP / Octane) |
| everything else                            | React build (`frontend/dist`), unknown paths → `index.html` |

The config is `backend/Caddyfile`.

## 1. Build the frontend

```bash
cd frontend
npm ci
npm run build          # → frontend/dist
```

`dist/` is static: rebuild it on every frontend change.

## 2. Backend

```bash
cd backend
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan app:index-message-search   # once: search text of older messages (new ones are indexed on save)
php artisan config:cache && php artisan route:cache
```

Required `.env` values for production (names only):

| Variable | Value |
|---|---|
| `APP_URL` | `https://hellmione.de` |
| `FRONTEND_URL` | `https://hellmione.de` (links in emails and push notifications) |
| `SANCTUM_STATEFUL_DOMAINS` | `hellmione.de,www.hellmione.de` |
| `SESSION_DOMAIN` | `hellmione.de` (or empty when only one host is used) |
| `SESSION_SECURE_COOKIE` | `true` |
| `BROADCAST_CONNECTION` | `pusher` (+ the `PUSHER_*` keys) |
| `CACHE_STORE` | a shared store (`redis`/`database`) – voice call state lives in the cache |
| `QUEUE_CONNECTION` | `database` or `redis` – push notifications are queued (needs the worker below) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | web push keys (`php artisan webpush:vapid` generates them); without them desktop notifications are off |

Voice calls (optional, `config/webrtc.php`): `WEBRTC_STUN_URLS` (comma separated, Google STUN by
default), `WEBRTC_TURN_URLS` (e.g. `turn:turn.hellmione.de:3478,turns:turn.hellmione.de:5349`) with
either `WEBRTC_TURN_SECRET` (coturn `use-auth-secret`, short-lived credentials, `WEBRTC_TURN_TTL`) or
`WEBRTC_TURN_USERNAME` + `WEBRTC_TURN_CREDENTIAL`, and `WEBRTC_MAX_PARTICIPANTS` (default 8, mesh).
Without TURN, calls fail between users behind strict NAT / mobile networks.

System images (default avatar, borders, seeded emoticons) live in `backend/storage/uploads/system`.
They are not in git – copy them from the old server.

## 3. Start

From `backend/`:

```bash
SPA_ROOT=/absolute/path/to/frontend/dist php artisan octane:frankenphp --caddyfile=Caddyfile
```

`SPA_ROOT` defaults to `../frontend/dist` (relative to `backend/`).

Scheduled tasks (expired group mutes and presence – users whose tabs went silent – every minute,
unsent chat attachments hourly) need the
Laravel scheduler – a cron entry on the server:

```cron
* * * * * cd /absolute/path/to/backend && php artisan schedule:run >> /dev/null 2>&1
```

Push notifications are sent by a queue worker – keep it running (systemd / supervisor) and restart it
after each deploy (`php artisan queue:restart`):

```bash
php artisan queue:work --tries=3
```

## Checks after deploying

- `https://hellmione.de/` shows the login page; reloading `https://hellmione.de/groups/1` works.
- `https://hellmione.de/up` returns 200.
- Logging in works (cookies are set for the domain), and new messages appear live in a second browser.
