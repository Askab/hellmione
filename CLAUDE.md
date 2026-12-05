# Hellmione 2
 
Discord-inspired chat application, being split from a Laravel monolith into:
 
- `backend/` – Laravel JSON API + Pusher (WebSockets via Laravel broadcasting). See `backend/CLAUDE.md`.
- `frontend/` – React SPA (Vite). See `frontend/CLAUDE.md`.
 
The old Blade/plain-JS frontend still lives in `backend/resources/` and `backend/public/`.
It is being replaced feature by feature – do not delete it unless asked.
 
## Local dev
 
| Part     | Command (run in its folder) | URL                    |
|----------|-----------------------------|------------------------|
| Backend  | `php artisan serve`         | http://localhost:8000  |
| Frontend | `npm run dev`               | http://localhost:5173  |
 
Always use `localhost`, never `127.0.0.1` – cookies are bound to the host name.
 
## Authentication (decided)
 
Laravel Sanctum **SPA (stateful, cookie-based) authentication**:
 
- Session cookie is `HttpOnly`, `Secure` (prod), `SameSite=Lax`; CSRF via `XSRF-TOKEN` cookie.
- Login flow: `GET /sanctum/csrf-cookie` → `POST /login` → requests with `credentials: 'include'`.
- Never use API tokens, JWT or `localStorage`/`sessionStorage` for auth in the SPA.
- SPA and API must share the same top-level domain in production (same origin preferred).
- Private/presence channels (Pusher) authorize through the same session (`/broadcasting/auth`).
 
## Cross-cutting rules
 
- API contract changes touch both sides: update backend route + tests and frontend calls together.
- SPA endpoints live under `/api` (`backend/routes/api.php`). Their errors use Laravel's default
  format (`message`, `errors`) – frontend relies on it. Legacy routes (`backend/routes/app/*`)
  use `{ error, data }` instead; when porting a feature, add a new `/api` endpoint rather than
  calling the legacy route from React.
- Production runs on FrankenPHP/Caddy (`backend/Caddyfile`).
- Uploaded files live in `backend/storage/uploads` (gitignored). System assets (default avatar,
  borders, seeded emoticons) are `File` rows named `system/...` and must be copied there from the
  old deployment – a fresh checkout has none, so those images return 404.
- Code, comments and commit messages in English.
 