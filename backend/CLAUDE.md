# Backend (Laravel)

## Stack

- PHP ^8.2, Laravel 12 (see `composer.json`), MySQL, Redis (predis)
- Laravel Sanctum (SPA cookie auth), Pusher via Laravel broadcasting (WebSockets; Reverb is installed
  but unused), web push (`laravel-notification-channels/webpush`)
- Laravel Octane on FrankenPHP in production (`Caddyfile`, `php.ini`) – avoid static/request state leaking between requests
- Translations: `lang/` (laravel-lang), keys like `__('common/group.you-are-not-member')`
- Tests: PHPUnit 11 (class-based, not Pest) + Mockery. Formatter: Laravel Pint.

## Commands (run in `backend/`)

- Tests: `php artisan test` – single file/test: `php artisan test --filter=ProfileControllerTest`
- Format changed files: `vendor/bin/pint --dirty`
- Routes: `php artisan route:list`
- Queue worker (web push notifications are queued – needed locally too unless `QUEUE_CONNECTION=sync`):
  `php artisan queue:work`
- Scaffold a new domain (model, migration, provider, repository, service, validator + interfaces and an
  `Api\<Namespace>` JSON controller; register its routes in `routes/api.php` yourself):
  `php artisan app:apply-crud-pattern --name=Foo --namespace=Common`
- Never run `migrate:fresh`, `migrate:reset` or `db:wipe`.

## Architecture

Layered, every layer behind an interface, grouped by domain
(`Common`, `Customize`, `Emoji`, `File`, `Message`, `User`, `Voice`, `Auth`):

```
Controller → Validator → Service → Repository → Eloquent model
```

- Controllers (`app/Http/Controllers/<Domain>/`) stay thin; they inject interfaces only.
- Validators: `App\Validators\Interfaces\<Domain>\I<Name>Validator`. Use
  `IValidatorHelper::validateOrFail()`: returns the validated data or throws `ValidationException`
  (422, Laravel's default format). The older `validate()` (`['error' => bool, 'data' => …]`) and the
  `validateNew/Update/Delete` methods built on it are leftovers of the removed legacy controllers.
- Services: `App\Services\Interfaces\<Domain>\I<Name>Service` – business logic.
- Repositories: `App\Repositories\Interfaces\<Domain>\I<Name>Repository` – all DB queries.
- Each domain has its own `app/Providers/<Name>ServiceProvider.php` that binds the
  interfaces as `singleton`s; new providers must be added to `bootstrap/providers.php`.
- External GIF APIs: `app/Api/Gif` (`IGifProvider`, Klipy/Tenor), bound in `ApiProvider`. Providers return
  normalized pages `{ items: [{ id, title, url, preview_url, poster_url, width, height }], has_next }` –
  `url`/`preview_url` are mp4 videos (a .gif is 10–100× bigger). GIF picker: `Api\Emoji\GifController`
  (`gifs/trending`, `gifs/search?q=&page=`, `gifs/categories` – first result of each term in
  `api.klipy.categories`, cached a day –, `gifs/favorites` + `PUT/DELETE gifs/favorites/{id}`).
  A GIF message: `POST groups/{id}/messages` with `gif` (stored in the `messages.gif` JSON column, returned
  as `gif`); `Validators\Emoji\GifPayload` only accepts https URLs of `api.klipy.media_hosts`.
- File uploads always go through `IFileService::upload(UploadedFile, $attributes)` (stores the file for
  the current user and creates the `File` record). Serve files to the SPA via `GET /api/files/{id}`;
  build URLs with `App\Http\Resources\FileUrl::for($fileId)`.
- Chat attachments: `POST /api/attachments` (one file, `IFileValidator::validateApiAttachment` – allowed
  extensions from `config/file.php` incl. `text_extensions`, content checked with finfo) creates a
  `File` with `is_attachment`, `original_name`, `mime`; `POST groups/{id}/messages` takes `file_ids[]`
  (own unsent uploads, max `file.max_attachments`; text may then be empty); `DELETE
  messages/{id}/files/{fileId}` removes one (an empty message is deleted). Output: `AttachmentResource`
  (`kind` from `FileKindEnum`: image/video/audio/text/file). `IFileService::canView()`: files attached
  to messages only for those groups' members, unsent attachments only for the uploader, other files for
  everyone. `/api/files/{id}` sends `CSP: sandbox`, text/code as `text/plain`, SVG and other files as
  downloads (`?download=1` forces it), supports Range. `app:prune-pending-attachments` (hourly)
  deletes unsent uploads older than `file.pending_attachment_ttl_hours`.
- Files window: `GET groups/{id}/files` (`Api\Message\GroupFileController`, `GroupFileResource`) – the
  files of the group's messages the member can see (`last_deleted_at`); `sort` name|size|date|uploader
  (`GroupFileSortEnum`, default date desc) + `direction`; keyset paging: each row's opaque `cursor`
  (`GroupFileCursor`: sort value + link id) is sent back as `?cursor=`; page size
  `file.files_window_page_size`. Filters `q` (name, `%`/`_` literal), `ext[]`, `kind` (image|video|audio|text), `uploader_id`,
  `from`/`to` (Y-m-d, message date); the first page adds `extensions` and `uploaders` for the filters.
- `FileService` depends on `UserService`, so `UserService` must not depend on `FileService`
  (circular). Profile logic that needs uploads lives in `User\ProfileService`.
- User-provided HTML (formatted names) goes through `IHtmlSanitizerService::sanitizeInline()`
  on save and on output – legacy rows may contain unsanitized HTML.
- Password rules: `Password::defaults()` (set in `AuthServiceProvider`: min 8, mixed case,
  number, symbol). Use it for every new password field; the SPA shows the same list.
- Real-time: events in `app/Events` (`PrivateWebsocket`, `WebRTCSignalEvent`),
  channel auth in `routes/channels.php`. Notify a user with
  `new PrivateWebsocket($userId, 'message.new', ['id' => …, 'group_id' => …])` → `{ error, data: { type, data } }`
  on `private-websocket.user.{id}`. Payloads carry ids and plain values only (the constructor rejects
  models/collections): events reach every member, and Pusher drops events over ~10 KB.
  Clients fetch full records from `/api` by id.

## Routing (`bootstrap/app.php`)

The backend is a JSON API only (no web pages): `routes/api.php` (`/api` prefix, Sanctum),
`routes/channels.php` (broadcast channel auth at `/broadcasting/auth`), `routes/console.php`, `/up`.
Unauthenticated JSON requests get 401; browsers are redirected to `/login` (the SPA).

- `routes/api.php` – every endpoint lives here (the Vite dev proxy forwards `/api`, `/sanctum`,
  `/broadcasting`; Caddy does the same in production).
  Auth: `login`, `logout`, `user`, `auth/config`, `register`, `forgot-password`, `reset-password`,
  `email/verify/{id}/{hash}` (`signed:relative`). Auth emails link to the SPA
  (`config('app.frontend_url')`, env `FRONTEND_URL`) – see `AuthServiceProvider::boot()`.
  Settings: `profile` (+ `avatar`, `cover`, `password`, `nameplate`), `profile-picture-borders`,
  `themes` (+ `{id}/activate`), `emojis` (+ `{id}/image`), `files/{id}`.
  Chat: `groups` (+ `{id}`, `{id}/read`, `{id}/typing`), `groups/{id}/messages` (oldest first; `?before=`
  older, `?after=` newer, `?around=` the page around a message – a jump from search),
  `groups/{id}/messages/search` (`q` – every word, in `messages.search_text`: plain text + attachment
  names + GIF title, utf8mb4_unicode_ci so case/accent insensitive, kept up to date by
  `IMessageRepository::refreshSearchText()`; `from`, `has[]` image|video|file|link|gif,
  `before`/`after`/`during`, `sort`, `cursor`; `{ messages, total, has_more }`), `messages/{id}` (show/patch/delete own), `realtime/config` (public Pusher key).
  Reactions & pins: `messages/{id}/reactions` (toggle; unicode emoji or `:name:` of a custom
  emoticon), `reactions/frequent` (the user's most used), `messages/{id}/pin` (`pinned`: group-level –
  one pin per message, any member can pin/unpin), `groups/{id}/pins` (the pinned messages a member can see,
  latest pin first, `PinnedMessageResource`: + `pinned_by`, `pinned_at`). `message_reactions.emoji` is `utf8mb4_bin`:
  the default collation treats different emoji as equal.
  Other: `push-subscription` (POST save / DELETE `?endpoint=`), `push/config` (`{ public_key }`, null without
  VAPID keys), `proxy/image` (allowlisted link-preview images).
  Web push: `MessageService::notifyByPush()` after a normal message – every member except the author and
  Busy users; muted members only when mentioned. `NewMessageNotification` (queued, `tag` = `group-{id}`, so a
  conversation has one notification; text from `MessagePushText`). VAPID keys: `config/webpush.php`.
  `GroupSummaryResource` has `last_read_at` (sidebar and `groups/{id}`; the SPA's "New messages" line).
  Groups (`Api\Message\GroupManagementController`, `IGroupManagementService`): POST `groups` (name, title,
  `user_ids` – friends only, max 50 members), PATCH `groups/{id}`, POST/DELETE `groups/{id}/picture`,
  POST `groups/{id}/members`, DELETE `groups/{id}/members/{userId}`, POST `groups/{id}/leave`; my own
  settings: PUT `groups/{id}/mute` (`minutes` 15|60|480|1440, null = until turned on, 0 = unmute), PUT
  `groups/{id}/pin`, POST `groups/{id}/clear` (my `last_deleted_at`). Roles: the owner (`creator_id`,
  `owner_id` in the resources) edits and removes members; any member invites friends; when the owner
  leaves, the earliest joined member becomes the owner. Joined/left/kicked system messages (one each);
  `group.updated` to the members, `group.removed` to whoever was removed / left. Private conversations
  only have the own settings.
  Friends (`Api\User\FriendController`, `IFriendService`/`IFriendRepository`, users_users_connections):
  `friends` (friends, incoming, outgoing – `FriendResource` with `status_text`), `friends/requests` (POST by
  exact `email`; a request to someone who asked me accepts it), `…/{userId}/accept|decline`, DELETE
  `friends/requests/{userId}` (cancel), DELETE `friends/{userId}`, POST `friends/{userId}/conversation`
  (`IGroupService::getOrCreateConversation`). Every change sends `friend.updated` to both users.
  Presence (`Api\User\PresenceController`, `IPresenceService`): each SPA tab POSTs `presence/heartbeat`
  (`tab_id`, every 30 s) and `presence/leave` when closing; tabs live in the cache, `users.last_seen_at`
  feeds `app:prune-presence` (every minute). `user_preferred_status_id` = chosen status,
  `user_status_id` = what others see (Offline without a tab or when Invisible). PATCH `profile/status`
  (`status_id` 1–6, `status_text`). `user.statusUpdated` `{ user_id, status_id, status_text }` goes to the
  audience only (`IUserRepository::audienceIds()`: friends + group mates + self; self also gets
  `preferred_status_id`).
  Voice calls (`Api\Voice\CallController`, `ICallService`, config `config/webrtc.php`): WebRTC mesh,
  state in the cache (`call:{groupId}`, `call_user:{userId}`, lock `call_lock:{groupId}`; participants
  without a heartbeat for `heartbeat_ttl` are dropped). `calls/active`, `groups/{id}/call`
  (+ `join` → call + `ice_servers` (TURN credentials), 409 when full; `leave`, `heartbeat` (media flags),
  `signal`), `calls/signals/{uuid}` (one-time SDP mailbox: SDPs are too big for Pusher, the event
  carries only `signal_id`; ICE candidates go inline). Events: `call.updated {group_id}` to every
  member, `call.signal {group_id, from, type, signal_id|candidate}` to one peer. Signal types:
  `offer`/`answer` (mailbox; with `streams` `{streamId: 'camera'|'screen'}` so the receiver can tell
  videos apart), `candidate`, and `watch`/`unwatch` (a viewer asks for a screen share – shares are
  only sent to viewers). `calls/active` items have `live` (someone shares the screen). Presence channel
  `call.{groupId}` lets clients notice closed tabs early.
  The SPA sends editor HTML (`html`); `MessageService::sendFormatted()` cleans it with
  `IHtmlSanitizerService::sanitizeMessage()` (formatting allowed by `config/formatting.php`, URLs
  linked with `rel` before `href` – the link preview crawler relies on it) and stores it in `<p>`.
  Chips in messages (only their exact form survives `sanitizeMessage()` / `sanitizeRich()`):
  `<span class="mention" data-mention="user|everyone|here" data-user-id>`, `<span class="timestamp"
  data-time data-format="t|d|f|R">`, `<span class="game-mention">`. `MentionExtractor` reads them;
  `MessageService` refuses mentions of non-members (422) and fills `message_mentions` (named + every
  member for @everyone + online members for @here, never the author) on send and edit;
  `MessageResource.mentions_me`.
  Names use `sanitizeInline()` (same style limits). Stored message HTML (incl. old CKEditor content)
  is sanitized on output with `sanitizeRich()`.
  Controllers live in `App\Http\Controllers\Api\<Domain>` and return `JsonResource`s
  (`app/Http/Resources`, no `data` wrapper – `JsonResource::withoutWrapping()`).
- Rate limits: give every `throttle:max,minutes,prefix:` its own prefix – unnamed throttles share one
  counter per user, so `throttle:30,1` on a route would also count every other request.
  `sdp` is excluded from `TrimStrings` (`bootstrap/app.php`): browsers reject an SDP without its final line break.
- Responses use Laravel's default format: validation → 422 `{ message, errors }`.
  Return only the fields the SPA needs (never emails of other users).

## Tests

- Test DB: MySQL `hellmione_test` (set in `phpunit.xml`; credentials from `.env`). XAMPP MySQL must be running.
  Tests using `RefreshDatabase` wipe it – never point tests at `hellmione`.
- Folder mirrors `app/`, one test class per class:
  - `tests/Feature/Controllers/Api/…` – HTTP tests of the `/api` controllers
  - `tests/Unit/Services/…` – `Mockery::mock()` the repository/service interfaces
  - `tests/Unit/Repositories/…` – `RefreshDatabase` + real models/factories
  - `tests/Unit/Validators/…`
- Method names: `test_snake_case_description(): void`.
- `/api` tests: `RefreshDatabase` + `$this->actingAs($user, 'sanctum')` (`User` has no
  `HasApiTokens`, so `Sanctum::actingAs()` doesn't work). Login/session tests set `sanctum.stateful`
  and send the SPA's `Origin`/`Referer` (see `tests/Feature/Controllers/Api/AuthControllerTest.php`).
- Uploads can't be stored in tests (`move_uploaded_file` fails outside real requests): mock the
  service (`INameplateService`, `IProfileService`, …) and send `UploadedFile::fake()`.
- Never write to or delete real `storage/uploads/...` folders in tests; point
  `file.storage_user_upload_path` to `framework/testing/...` (see `Api/File/FileControllerTest`).
- Mock service interfaces with `$this->mock(IXxxService::class)`; return real
  `Eloquent\Collection` / model instances matching the interface's return types.
- Call `setAppends([])` on models in mocked responses to avoid accessor queries.
- Cover the happy path and meaningful edge cases (missing/invalid input, unauthorized, not found).
