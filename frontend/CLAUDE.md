# Frontend (React SPA)
 
## Stack
 
- React 19, Vite 8, plain JavaScript (`.jsx`, no TypeScript)
- Routing: React Router (`react-router`, `BrowserRouter` in `main.jsx`, routes in `App.jsx`)
- Linter: Oxlint (`.oxlintrc.json`). Tests: Vitest + React Testing Library (jsdom).
 
## Commands (run in `frontend/`)
 
- Dev server: `npm run dev` (http://localhost:5173)
- Lint: `npm run lint`
- Build: `npm run build`
- Tests: `npm run test` (watch: `npm run test:watch`). Always use these scripts, not `npx vitest`:
  `scripts/vitest.mjs` fixes a Windows drive-letter casing bug (`h:\` vs `H:\`) that breaks every test file.
 
## Talking to the backend
 
- Auth is Sanctum SPA cookie auth – see root `CLAUDE.md`. Never store tokens
  or user secrets in `localStorage` / `sessionStorage`.
- All API requests go through `src/api/client.js` (`api.get/post/put/patch/delete`).
  It sends `credentials: 'include'`, `X-XSRF-TOKEN` and `Accept: application/json`,
  retries once after `419` (refetches `/sanctum/csrf-cookie`) and throws `ApiError`
  (`status`, `data`). Never call `fetch` directly; put endpoint wrappers in `src/api/<domain>.js`
  (like `src/api/auth.js`).
- Paths are relative (`/api/...`); in dev the Vite proxy (`vite.config.js`) forwards
  `/api`, `/sanctum` and `/broadcasting` to http://localhost:8000.
- `401` → the client dispatches `auth:unauthorized`, `AuthProvider` clears the user and
  `RequireAuth` redirects to `/login`.
- Auth state: `src/auth/` – `AuthProvider` + `useAuth()` (`user`, `status`, `login`, `logout`),
  `useAuthConfig()` (`registrationEnabled`), route guards `GuestOnly` / `RequireAuth`.
- Auth screens live in `src/features/auth/` and share `AuthLayout`, `TextField`, `PasswordField`,
  `BackToLoginLink` and `formErrors.js` (maps `ApiError` → field errors / form error).
  Links in backend emails open `/reset-password?token&email` and `/verify-email/:id/:hash?expires&signature`.
- Uploads: `api.upload(path, { field: File })` (multipart). Check type/size first with
  `validateImageFile()` from `src/utils/files.js`; the backend validates again.
- Real-time: `src/realtime/` – `RealtimeProvider` connects Laravel Echo (Pusher, config from
  `GET /api/realtime/config`, channel auth through `api.post`) and re-emits the backend's
  `{ type, data }` user events on an `EventBus`. Subscribe with `useRealtimeEvent('message.new', fn)`.
  Event payloads only contain ids (e.g. `{ id, group_id }`): fetch the record from `/api`.

## App structure (logged in)

- `features/shell/AppProviders` (route element) → `RealtimeProvider`, `ProfileProvider`,
  `ThemeProvider`, `GroupsProvider`, then `AppShell` (header, conversation list, user bar, `<Outlet />`).
- Routes: `/` → `ChatHome`, `/groups/:groupId` → `ChatView` (chat + member list). Settings are a
  child route `…/settings/:page` of either, rendered by `AppShell` as a dialog on top, so the open
  conversation stays mounted (`features/settings/SettingsModal`: profile, password, style, emoticons).
- Chat (`features/chat/`): `useGroups()` (sidebar list, reloaded on realtime events),
  `useConversation(groupId)` (messages, paging, send/edit/delete, typing; state in the pure
  `conversationReducer`). Render message HTML only via `sanitizeRichHtml()`.
  Message actions: right click / Menu key / "More" → `MessageContextMenu` (quick reactions from
  `useFrequentReactions`, Edit, Reply, Pin, Copy, Delete); reactions under messages in
  `MessageReactions` (custom emoticon reactions are `:name:`, shown via `ReactionEmoji`).
- `useProfile()` – full profile (`avatar_url`, `cover_url`, `nameplate_url`, `border`, `html_name`…);
  `useTheme()` – themes, active theme, `setPreviewData()` for live preview while editing.
- Themes are applied as CSS custom properties on `<html>` (`--accent`, `--app-bg`, `--window-bg`, …,
  see `features/theme/themeUtils.js`); use these variables in new UI instead of fixed colors.
- Shared UI: `components/Avatar` (picture + border), `UserName` (formatted name),
  `NameplateBanner` (nameplate image behind a name), `components/password/*` (requirements, strength).
- Never render `html_name` or other user HTML without `sanitizeInlineHtml()` (DOMPurify).
- Rich text input: `components/editor/RichTextEditor` (messages: `multiline`, names: single line).
  Formatting only applies to selected text: bold, italic, underline, strike, sub/sup, color,
  background, font size (10–22 px) and font family. The engine (`engine.js`) is DOM/Range based
  and framework-free – no `document.execCommand`. Options are in `editor/formats.js`; keep them in
  sync with `backend/config/formatting.php`. Uncontrolled: `initialHtml` + `ref` (`getHtml`, `clear`…).
- Emoji (`components/emoji/`): `EmojiPicker` (search, categories, recent, skin tone – reuse it for
  reactions), `emojiData.js` (emojibase, joypixels shortcodes + iamcal aliases, lazy-loaded),
  `useCustomEmojis()` (server emoticons from `CustomEmojiProvider`). `RichTextEditor` with `emoji`
  adds the picker, `:code` suggestions and auto-converts a typed `:code:`. Custom emoticons are
  stored as `<img class="custom-emoticon" src="/api/files/{id}" alt=":name:">` (one character for
  the editor's offsets). Recent emoji and skin tone are kept in localStorage.
- Mentions: `RichTextEditor` with `mentions={{ members, groupChat }}` suggests members and @everyone /
  @here (groups only) / @game / @time after "@" (`mentionSuggestions.js`; `AtomForm` asks for the game
  name or the time and format). Chips are atoms (`editor/atoms.js`): `data-atom` +
  `contenteditable="false"` in the editor only, one character for the offsets, never split, unwrapped
  or merged by the engine. Messages: `renderChips()` (current member names, mine marked, times in the
  reader's time zone, relative ones re-rendered every minute) via `MentionContext` from `ChatView`;
  `message.mentions_me` highlights the message.
- GIFs (`components/gifs/`, `components/expressions/`): the message box's GIF and emoji buttons open
  `ExpressionPicker` (GIFs / Emoji tabs; `RichTextEditor` with `onGifSelect`). `GifPicker`: start page
  (Favourites, Trending, category tiles), search, two-column masonry (`masonry.js`), infinite scroll
  (`useGifResults`), stars; "Powered by KLIPY" is required. `GifMedia` plays GIFs as muted looping
  videos (falls back to `<img>` for old .gif favourites). Favourites: `useGifFavorites()` (shared store,
  optimistic toggle). A picked GIF is sent at once as its own message (`gif` field); shown by `MessageGif`.
- Voice calls (`features/call/`): `CallProvider` (in `AppProviders`) + `useCall()` (`call`,
  `activeCalls`, `speaking`, `quality`, `volumes`, `muted`, `deafened`, `join`, `leave`, `toggleMute`…);
  UI: `CallButton` (chat header), `CallPanel` (`ParticipantTile` – camera or avatar, per-user volume
  0–200%; `StreamTile` – screen shares, "Watch Stream", own volume via `screenAudioId()`; controls with
  `ScreenShareMenu` quality picker), `VoiceStatus` (above the user bar). Video plays in `VideoView`
  (always muted: all call audio goes through the `AudioMixer`). Screen shares are only sent to
  participants who asked to watch them (mesh upload); camera/screen presets in `rtc/mediaPresets.js`. WebRTC lives in framework-free modules in `call/rtc/` – `CallSession` (orchestrates
  peers, emits `change`, `snapshot()`), `PeerConnection` (perfect negotiation), `SignalingChannel`,
  `MediaManager`, `AudioMixer` (Web Audio: volume, deafen, levels), `speaking.js`,
  `connectionQuality.js`; tested with `rtc/fakes.js`. `CallProvider` takes `factories` for tests.

- Groups (`features/groups/`): `CreateGroupButton` (app header) → `CreateGroupModal` (name, subtitle,
  picture, `FriendPicker`); `GroupSettingsButton` (chat header ⚙) → `GroupSettingsModal` (sidebar:
  Overview – owner edits, Members – owner removes / anyone invites friends, Notifications – mute & pin,
  Privacy – clear my history & leave; private chats: the last two). Conversation list: `ConversationFilter`
  (Groups / Chats) and `GroupContextMenu` on right click (mark read, pin, mute, leave). `group.updated`
  refreshes the open conversation, `group.removed` sends me home with a notice (`ChatHome`).
- Friends (`features/friends/`): `FriendsProvider` (in `AppProviders`: friends + requests, live via
  `friend.updated` / `user.statusUpdated`, `setMyStatus()`; also runs `usePresence()` – heartbeats per tab,
  goodbye on `pagehide`) and `useFriends()`. `FriendsButton` (header, badge = incoming requests) opens
  `FriendsModal` – MSN-style: my card (nameplate, `StatusPicker`, `PersonalMessage` = `status_text`),
  search, `AddFriendForm` (exact email), collapsible `FriendSection`s (Friend requests / Available / Offline /
  Sent requests) of `FriendRow`s; double-click or Enter opens the private conversation, right click the menu.
  Profile has `status_id` (what others see) and `preferred_status_id` (what I chose).
- Pinned messages (`features/chat/pins/`): `PinnedMessagesButton` in the chat header opens a dropdown
  (`usePinnedMessages()` – loaded when opened, reloaded on pin/edit/delete events) with Jump and Unpin.
  Search hits and pins share `MessagePreview`.
- Search (`features/chat/search/`): `MessageSearchBox` in the chat header (Discord-like `from:`,
  `has:`, `before:`/`after:`/`during:` filters with suggestions, parsed by `searchQuery.js`),
  `useMessageSearch()` and `SearchResultsPanel` (in place of the member list; hits highlighted by
  `searchHighlight.js` – case/accent insensitive like the server). "Jump" → `useConversation().jumpTo()`
  loads the page around the message (`jump` in `conversationReducer`; `hasNewer` while viewing older
  messages: new ones wait, scrolling down loads newer pages, "Jump to present" returns).
- Attachments (`features/chat/attachments/`): `useAttachmentUploads()` (lives in `ChatView`; uploads
  start at once via `api.uploadWithProgress` (XHR, progress, abort); paperclip, paste and drop on the
  conversation), `AttachmentTray` (composer), `MessageAttachments` (image grid + `ImageViewer`, video,
  `AudioPlayer`, `TextPreview` – first 64 KB via `api.getTextStart` (HTTP Range), code highlighted by
  `codeHighlight.js` (highlight.js core + languages loaded on demand), `FileCard`). Allowed types and
  limits in `attachmentTypes.js` – keep in sync with `backend/config/file.php`.
- Files window (`features/chat/files/`): `GroupFilesButton` (chat header, next to the call button) opens
  `GroupFilesModal` – a sidebar like the settings with `FilesSection` (search, type/uploader/date filters,
  sortable column headers, load more) and `GallerySection` (images only, `kind: 'image'`, opens
  `ImageViewer`); both fed by `useGroupFiles()` (debounced search, stale answers ignored, reloads on
  message events). File type badges: `components/FileTypeIcon`.

- Notifications (`features/notifications/`): Settings → Notifications (`NotificationSettings`) and the
  `PushPromptBanner` (under the app header, dismissable) use `usePushNotifications()` (status `loading` /
  `unsupported` / `unavailable` – no server key / `ready`; `enable()`, `disable()`), built on the
  framework-free `pushClient.js` (service worker `public/notifications-sw.js`, subscription, `env` for tests).
  Unread indicator (Discord-like): `unreadSummary()` – count = mentions + unread private messages (muted:
  mentions only), plain group messages only make a dot; `useUnreadIndicator()` (in `AppShell`) sets the tab
  title ("(3) Hellmione" / "• Hellmione") and the favicon badge (`faviconBadge.js`, canvas).
  "New messages" line in the chat: `firstUnreadId()` from the group's `last_read_at` at opening; gone once I write.

## Conventions
 
- Function components and hooks only.
- One component per file, PascalCase file names (`MessageList.jsx`).
- Keep `src/` organized by feature (e.g. `src/features/messages/`), shared UI in `src/components/`.
- Styles: plain CSS file next to the component (`LoginPage.css`), global styles in `src/index.css`
  (incl. `.sr-only`).
- When porting a feature, the removed legacy UI is the reference for behavior:
  `git show e4b8025:backend/resources/js/<path>` (Blade views: `backend/resources/views/`).
  For the look, the mockups in `design/` take precedence.
- Static files in `public/`: `fonts/` (fonts of legacy message formatting, `src/legacyFonts.css`),
  `sounds/`, `images/`, favicons, `site.webmanifest`, `notifications-sw.js` (web push).

## Tests

- Tests live in `tests/`, mirroring `src/` (like the backend's `tests/` mirrors `app/`):
  `src/features/chat/ChatView.jsx` → `tests/features/chat/ChatView.test.jsx`. Never put tests in `src/`.
  Shared helpers and the Vitest setup are in `tests/support/`; WebRTC test doubles in `tests/features/call/rtc/fakes.js`.
- Import the code under test relatively (`../../../src/features/chat/ChatView`). `vi.mock()` paths are relative
  to the test file too (`vi.mock('../../src/api/auth')`). Mock API modules, not `fetch` (except in `tests/api/client.test.js`).
- Render pages with `renderWithRouter(element, { path, url })` from `tests/support/`; other routes render
  `route:<pathname>`, so navigation can be asserted. Provide auth with `<AuthContext value={…}>`.
- Logged-in pages: `renderWithProviders(element, { auth, profile, theme, groups, routes })` gives
  auth, realtime, profile, theme and groups contexts with mock functions (returned for assertions).
  Fire realtime events with `realtime.bus.emit(type, data)`; `makeFile(name, size, type)` for uploads.
- Query by role/label (`getByRole`, `getByLabelText`), interact with `userEvent`.
- Cover the happy path and meaningful edge cases (validation errors, 429, network failure, missing params).

## Design
- Mockups are in `design/` (one PNG per screen). Before building or changing a page,
  open the matching mockup and follow it.
- Colors, fonts and spacing: see `design/README.md`.
 