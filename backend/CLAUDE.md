# Backend (Laravel)
 
## Stack
 
- PHP ^8.2, Laravel 12 (see `composer.json`), MySQL, Redis (predis)
- Laravel Octane, Laravel Reverb (WebSockets), web push notifications
- Tests: PHPUnit 11 (class-based, not Pest). Formatter: Laravel Pint.
 
## Commands (run in `backend/`)
 
- Tests: `php artisan test` – single file/test: `php artisan test --filter=HomeControllerTest`
- Format changed files: `vendor/bin/pint --dirty`
- Routes: `php artisan route:list`
- Never run `migrate:fresh`, `migrate:reset` or `db:wipe`.
 
## Architecture
 
- Controllers stay thin and call services through interfaces:
  `App\Services\Interfaces\<Domain>\I<Name>Service` (e.g. `Message\IMessageService`,
  `User\IUserService`, `Common\ICacheService`, `Customize\IThemeService`).
- New business logic goes into a service + its interface; register the binding
  next to the existing ones in the service provider.
- New endpoints for the React SPA return JSON. Blade views (`resources/views`) are legacy.
 
## Tests
 
Follow the style of `tests/Feature/Controllers/HomeControllerTest.php`:
 
- Folder mirrors `app/` (e.g. `tests/Feature/Controllers/…`), one test class per class.
- Method names: `test_snake_case_description(): void`.
- Controller tests: `$this->withoutMiddleware()`, `actingAs()` a user built with
  `User::factory()->make([...])` (no DB write unless the test needs it).
- Mock service interfaces with `$this->mock(IXxxService::class)`; return real
  `Eloquent\Collection` / model instances matching the interface's return types.
- Call `setAppends([])` on models in mocked responses to avoid accessor queries.
- Cover the happy path and meaningful edge cases (missing/invalid input, unauthorized, not found).
 