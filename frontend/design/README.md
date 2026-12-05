# Hellmione – design guidelines
 
Dark theme with a neon green glow. Screen mockups live in this folder, one PNG per screen.
If a mockup and this document disagree, this document wins for exact values.
 
## Screens
 
| File        | Screen   | Status        |
|-------------|----------|---------------|
| `login.png` | Login    | done (React)  |
| – (no mockup) | Register, reset password, email verification | done (React), styled like forgot password |
| `forgot-your-password.png` | Forgot password | done (React) |
| `chat-main-with-settings.png` | Main chat view | layout done (React), chat content planned |
| `settings-profile.png` | Settings – profile | done (React) |
| `settings-password-change.png` | Settings – password change | done (React) |
| `settings-style.png` | Settings – style | done (React) |
| `settings-emoticons.png` | Settings – emoticons | done (React) |
 
## Colors
 
| Token          | Value                       | Usage                                       |
|----------------|-----------------------------|---------------------------------------------|
| `--neon`       | `#2ee62e`                   | main accent: borders, icons, links, logo    |
| `--neon-soft`  | `rgba(46, 230, 46, 0.55)`   | card border                                 |
| `--neon-glow`  | `rgba(46, 230, 46, 0.35)`   | glow (box-shadow, text-shadow)              |
| `--bg`         | `#12161b`                   | page background                             |
| `--card-bg`    | `#161c1d`                   | cards and panels                            |
| `--field-bg`   | `#0f1316`                   | input fields                                |
| `--text`       | `#eef2f4`                   | primary text                                |
| `--muted`      | `#9aa3ab`                   | placeholders, secondary text                |
| `--error`      | `#ff5c5c`                   | invalid field border, error messages        |
 
Button gradient: `#4cf24c` → `#1fc41f` (top to bottom), dark button text (`#0b130b`).
Footer gradient: `#2aa62a` → `#1c7d1c`.
 
## Typography
 
- Font: **Outfit** (fallback: `system-ui`)
- Logo text: 48px, 700 (34px on mobile)
- Buttons: 24px, 700
- Input text: 18px; labels: 15px; error messages: 14px
- Body text: 16–17px, line height 1.4
 
## Shapes and spacing
 
- Card: 32px radius, 2px neon border, padding 32px / 54px (24px / 20px on mobile)
- Inputs and buttons: 10px radius, height 52px (input) / 56px (button)
- Vertical gap between elements in a card: 22px
- Icons: outline style (2px stroke), 24–26px, `currentColor`
 
## Effects
 
- Focused input: stronger green glow (`box-shadow`), no default outline
- Keyboard focus (`:focus-visible`): 2px neon outline, 3px offset
- Transitions: 0.15s ease; none when `prefers-reduced-motion` is set
 
## Rules
 
- New components use these values as CSS variables – never add new hard-coded colors.
- Every input has a `<label>`; every icon-only button has an `aria-label`.
- On mobile (≤ 640px) use a single column; cards take the full width.
- UI text is in English (translations will come later).
 