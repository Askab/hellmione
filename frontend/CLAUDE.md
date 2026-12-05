# Frontend (React SPA)
 
## Stack
 
- React 19, Vite 8, plain JavaScript (`.jsx`, no TypeScript)
- Linter: Oxlint (`.oxlintrc.json`). No test runner yet.
 
## Commands (run in `frontend/`)
 
- Dev server: `npm run dev` (http://localhost:5173)
- Lint: `npm run lint`
- Build: `npm run build`
 
## Talking to the backend
 
- Auth is Sanctum SPA cookie auth – see root `CLAUDE.md`. Never store tokens
  or user secrets in `localStorage` / `sessionStorage`.
- All API requests go through one shared client module (create it in `src/api/`
  if it doesn't exist yet) that sends `credentials: 'include'`, the `X-XSRF-TOKEN`
  header and `Accept: application/json`.
- On `401` redirect to login; on `419` refetch `/sanctum/csrf-cookie` and retry once.
- Real-time features use Laravel Echo with Reverb (to be added).
 
## Conventions
 
- Function components and hooks only.
- One component per file, PascalCase file names (`MessageList.jsx`).
- Keep `src/` organized by feature (e.g. `src/features/messages/`), shared UI in `src/components/`.
- The legacy UI in `backend/resources/` is the reference for behavior and look when porting a feature.

## Design
- Mockups are in `design/` (one PNG per screen). Before building or changing a page,
  open the matching mockup and follow it.
- Colors, fonts and spacing: see `design/README.md`.
 