# Backend (Laravel)

## Stack

- PHP ^8.2, Laravel 12 (see `composer.json`), MySQL, Redis (predis)
- Laravel Sanctum (SPA cookie auth), Pusher via Laravel broadcasting (WebSockets; Reverb is installed
  but unused), web push (`laravel-notification-channels/webpush`)
- Laravel Octane on FrankenPHP in production (`Caddyfile`, `php.ini`) – avoid static/request state leaking between requests
- Translations: `lang/` (laravel-lang), keys like `__('common/group.you-are-not-member')`
- Tests: PHPUnit 11 (class-based, not Pest) + Mockery. Formatter: Laravel Pint.

## Commands (run in `backend/`)

- Tests: `php artisan test` – single file/test: `php artisan test --filter=HomeControllerTest`
- Format changed files: `vendor/bin/pint --dirty`
- Routes: `php artisan route:list`
- Scaffold a new domain (model, provider, repository, service, validator, controller + interfaces):
  `php artisan app:apply-crud-pattern --name=Foo --namespace=Common`
- Never run `migrate:fresh`, `migrate:reset` or `db:wipe`.

## Architecture

Layered, every layer behind an interface, grouped by domain
(`Common`, `Customize`, `Emoji`, `File`, `Message`, `User`, `Voice`, `Auth`):

```
Controller → Validator → Service → Repository → Eloquent model
```

- Controllers (`app/Http/Controllers/<Domain>/`) stay thin; they inject interfaces only.
- Validators: `App\Validators\Interfaces\<Domain>\I<Name>Validator`. Legacy methods use
  `IValidatorHelper::validate()`, which returns `['error' => bool, 'data' => errors|validated]`.
  Methods for `/api` use `IValidatorHelper::validateOrFail()`, which returns the validated data
  or throws `ValidationException` (422, Laravel's default format).
- Services: `App\Services\Interfaces\<Domain>\I<Name>Service` – business logic.
- Repositories: `App\Repositories\Interfaces\<Domain>\I<Name>Repository` – all DB queries.
- Each domain has its own `app/Providers/<Name>ServiceProvider.php` that binds the
  interfaces as `singleton`s; new providers must be added to `bootstrap/providers.php`.
- External GIF APIs: `app/Api/Gif` (`IGifProvider`, Klipy/Tenor), bound in `ApiProvider`.
- File uploads always go through `IFileService::upload(UploadedFile)` (stores the file for the
  current user and creates the `File` record). Serve files to the SPA via `GET /api/files/{id}`;
  build URLs with `App\Http\Resources\FileUrl::for($fileId)`.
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
  Clients fetch full records from `/api` by id. The legacy Blade UI no longer updates live from them.

## Routing (`bootstrap/app.php`)

Routes are registered in the `using:` closure, so **`routes/web.php` is not loaded**.

- `routes/api.php` – `/api` prefix, `api` middleware, Sanctum (`auth:sanctum`).
  New SPA endpoints go here (the Vite dev proxy only forwards `/api`, `/sanctum`, `/broadcasting`).
  Auth: `login`, `logout`, `user`, `auth/config`, `register`, `forgot-password`, `reset-password`,
  `email/verify/{id}/{hash}` (`signed:relative`). Auth emails link to the SPA
  (`config('app.frontend_url')`, env `FRONTEND_URL`) – see `AuthServiceProvider::boot()`.
  Settings: `profile` (+ `avatar`, `cover`, `password`, `nameplate`), `profile-picture-borders`,
  `themes` (+ `{id}/activate`), `emojis` (+ `{id}/image`), `files/{id}`.
  Chat: `groups` (+ `{id}`, `{id}/read`, `{id}/typing`), `groups/{id}/messages` (`?before={messageId}`,
  id-based paging), `messages/{id}` (show/patch/delete own), `realtime/config` (public Pusher key).
  The SPA sends plain text; `MessageService::sendText()` escapes it into the legacy `<p>` HTML.
  Message HTML is sanitized on output with `IHtmlSanitizerService::sanitizeRich()`.
  Controllers live in `App\Http\Controllers\Api\<Domain>` and return `JsonResource`s
  (`app/Http/Resources`, no `data` wrapper – `JsonResource::withoutWrapping()`).
- `routes/app/<domain>.php` – legacy app routes: `web`, `auth`, `throttle:100,1`, `Localization`.
  Mostly `POST` + named routes, used by the Blade/JS frontend.
- `routes/socket.php` – WebSocket/WebRTC helpers (`throttle:1000,1`).

## Response formats

- **Legacy** controllers (`routes/app/*`) return `{ "error": bool, "data": ... }`, with HTTP 400
  for validation/permission errors. Don't change these while the legacy UI still uses them.
- **New `/api` endpoints** use Laravel's default format: `$request->validate()` / `ValidationException`
  → 422 `{ message, errors }` (see `Api\AuthController`). Return only the fields the SPA needs.
- Blade views (`resources/views`) and `resources/js` are legacy.

## Tests

- Test DB: MySQL `hellmione_test` (set in `phpunit.xml`; credentials from `.env`). XAMPP MySQL must be running.
  Tests using `RefreshDatabase` wipe it – never point tests at `hellmione`.
- Folder mirrors `app/`, one test class per class:
  - `tests/Feature/Controllers/…` – HTTP tests (style: `HomeControllerTest.php`)
  - `tests/Unit/Services/…` – `Mockery::mock()` the repository/service interfaces
  - `tests/Unit/Repositories/…` – `RefreshDatabase` + real models/factories
  - `tests/Unit/Validators/…`
- Method names: `test_snake_case_description(): void`.
- Legacy controller tests: `$this->withoutMiddleware()`, `actingAs()` a user built with
  `User::factory()->make([...])` (no DB write unless the test needs it).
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
