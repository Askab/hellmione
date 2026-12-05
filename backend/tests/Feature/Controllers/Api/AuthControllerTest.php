<?php

namespace Tests\Feature\Controllers\Api;

use App\Models\User;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Mockery\MockInterface;
use Tests\TestCase;

class AuthControllerTest extends TestCase
{
    use RefreshDatabase;

    private const SPA_ORIGIN = 'http://localhost:5173';

    private MockInterface $userService;

    protected function setUp(): void
    {
        parent::setUp();

        // Requests must look like they come from the SPA, otherwise Sanctum
        // does not start a session for them.
        config(['sanctum.stateful' => ['localhost:5173']]);
        $this->withHeaders([
            'Origin' => self::SPA_ORIGIN,
            'Referer' => self::SPA_ORIGIN.'/',
        ]);

        // handleAuthStatus() needs user status rows; the status logic has its own unit tests
        $this->userService = $this->mock(IUserService::class);
        $this->userService->shouldReceive('handleAuthStatus')
            ->andReturnUsing(fn () => auth()->user())
            ->byDefault();
    }

    public function test_login_with_valid_credentials_authenticates_user(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ]);

        $response->assertOk()
            ->assertExactJson(['id' => $user->id, 'name' => $user->name, 'email' => $user->email]);
        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_login_sets_user_online_status(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);
        $this->userService->shouldReceive('handleAuthStatus')->once()->with(true)->andReturn($user);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ])->assertOk();
    }

    public function test_failed_login_does_not_change_user_status(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);
        $this->userService->shouldNotReceive('handleAuthStatus');

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(422);
    }

    public function test_login_response_does_not_expose_sensitive_fields(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ]);

        $response->assertOk()
            ->assertJsonMissingPath('password')
            ->assertJsonMissingPath('remember_token');
    }

    public function test_login_with_wrong_password_fails(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors('email');
        $this->assertGuest('web');
    }

    public function test_login_with_unknown_email_fails(): void
    {
        $response = $this->postJson('/api/login', [
            'email' => 'nobody@example.com',
            'password' => 'whatever',
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors('email');
        $this->assertGuest('web');
    }

    public function test_login_requires_email_and_password(): void
    {
        $response = $this->postJson('/api/login', []);

        $response->assertStatus(422)->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_rejects_invalid_email_format(): void
    {
        $response = $this->postJson('/api/login', [
            'email' => 'not-an-email',
            'password' => 'whatever',
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_login_is_rate_limited(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong']);
        }

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ]);

        $response->assertStatus(429);
        $this->assertGuest('web');
    }

    public function test_me_returns_current_user(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'web')->getJson('/api/user');

        $response->assertOk()
            ->assertExactJson(['id' => $user->id, 'name' => $user->name, 'email' => $user->email]);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_logout_ends_session(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'web')->postJson('/api/logout');

        $response->assertNoContent();
        $this->assertGuest('web');
    }

    public function test_logout_requires_authentication(): void
    {
        $this->postJson('/api/logout')->assertUnauthorized();
    }

    public function test_logout_sets_user_offline_status(): void
    {
        $user = User::factory()->create();
        $this->userService->shouldReceive('handleAuthStatus')->once()->with(false)->andReturn($user);

        $this->actingAs($user, 'web')->postJson('/api/logout')->assertNoContent();
    }

    // ── auth config ──────────────────────────────────────────────────────────

    public function test_config_reports_registration_enabled(): void
    {
        config(['user.register.is_active' => true]);

        $this->getJson('/api/auth/config')
            ->assertOk()
            ->assertExactJson(['registration_enabled' => true]);
    }

    public function test_config_reports_registration_disabled(): void
    {
        config(['user.register.is_active' => false]);

        $this->getJson('/api/auth/config')
            ->assertOk()
            ->assertExactJson(['registration_enabled' => false]);
    }

    // ── register ─────────────────────────────────────────────────────────────

    private function validRegistration(array $overrides = []): array
    {
        return array_merge([
            'name' => 'John Doe',
            'email' => 'john@example.com',
            'password' => 'Secret-passw0rd',
            'password_confirmation' => 'Secret-passw0rd',
        ], $overrides);
    }

    public function test_register_creates_user_when_enabled(): void
    {
        config(['user.register.is_active' => true]);
        $this->userService->shouldReceive('create')
            ->once()
            ->with(['name' => 'John Doe', 'email' => 'john@example.com', 'password' => 'Secret-passw0rd'])
            ->andReturn(User::factory()->make(['id' => 10]));

        $this->postJson('/api/register', $this->validRegistration())
            ->assertCreated()
            ->assertJsonStructure(['message']);
        $this->assertGuest('web');
    }

    public function test_register_is_forbidden_when_disabled(): void
    {
        config(['user.register.is_active' => false]);
        $this->userService->shouldNotReceive('create');

        $this->postJson('/api/register', $this->validRegistration())
            ->assertForbidden()
            ->assertJsonStructure(['message']);
    }

    public function test_register_requires_all_fields(): void
    {
        config(['user.register.is_active' => true]);

        $this->postJson('/api/register', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_register_rejects_mismatched_password_confirmation(): void
    {
        config(['user.register.is_active' => true]);
        $this->userService->shouldNotReceive('create');

        $this->postJson('/api/register', $this->validRegistration(['password_confirmation' => 'different']))
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_register_rejects_password_without_number_and_symbol(): void
    {
        config(['user.register.is_active' => true]);
        $this->userService->shouldNotReceive('create');

        $this->postJson('/api/register', $this->validRegistration([
            'password' => 'OnlyLetters',
            'password_confirmation' => 'OnlyLetters',
        ]))->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_register_rejects_short_password(): void
    {
        config(['user.register.is_active' => true]);

        $this->postJson('/api/register', $this->validRegistration([
            'password' => 'short',
            'password_confirmation' => 'short',
        ]))->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_register_rejects_taken_email(): void
    {
        config(['user.register.is_active' => true]);
        User::factory()->create(['email' => 'john@example.com']);
        $this->userService->shouldNotReceive('create');

        $this->postJson('/api/register', $this->validRegistration())
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    // ── email verification ───────────────────────────────────────────────────

    /**
     * Turns the SPA link from the verification email into the API path the SPA calls.
     */
    private function verificationApiPath(User $user): string
    {
        $spaUrl = (new VerifyEmail)->toMail($user)->actionUrl;

        $this->assertStringStartsWith(config('app.frontend_url').'/verify-email/', $spaUrl);

        $parts = parse_url($spaUrl);
        $idAndHash = substr($parts['path'], strlen('/verify-email/'));

        return "/api/email/verify/{$idAndHash}?{$parts['query']}";
    }

    public function test_verify_email_with_valid_signed_link_succeeds(): void
    {
        $user = User::factory()->create();
        $this->userService->shouldReceive('verify')
            ->once()
            ->with($user->id, sha1($user->email))
            ->andReturn(true);

        $this->postJson($this->verificationApiPath($user))
            ->assertOk()
            ->assertJsonStructure(['message']);
    }

    public function test_verify_email_returns_422_when_service_rejects(): void
    {
        $user = User::factory()->create();
        $this->userService->shouldReceive('verify')->once()->andReturn(false);

        $this->postJson($this->verificationApiPath($user))
            ->assertStatus(422)
            ->assertJsonStructure(['message']);
    }

    public function test_verify_email_rejects_tampered_signature(): void
    {
        $user = User::factory()->create();
        $this->userService->shouldNotReceive('verify');

        $path = preg_replace('/signature=[^&]+/', 'signature=invalid', $this->verificationApiPath($user));

        $this->postJson($path)->assertForbidden();
    }

    public function test_verify_email_rejects_link_for_another_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $this->userService->shouldNotReceive('verify');

        // Reuse a valid signature with a different user id
        $path = str_replace("/verify/{$user->id}/", "/verify/{$other->id}/", $this->verificationApiPath($user));

        $this->postJson($path)->assertForbidden();
    }

    public function test_verify_email_rejects_expired_link(): void
    {
        $user = User::factory()->create();
        $this->userService->shouldNotReceive('verify');
        $path = $this->verificationApiPath($user);

        $this->travel(2)->hours();

        $this->postJson($path)->assertForbidden();
    }

    public function test_verify_email_rejects_unsigned_request(): void
    {
        $user = User::factory()->create();
        $this->userService->shouldNotReceive('verify');

        $this->postJson("/api/email/verify/{$user->id}/".sha1($user->email))->assertForbidden();
    }

    // ── forgot password ──────────────────────────────────────────────────────

    public function test_forgot_password_sends_reset_link(): void
    {
        $this->userService->shouldReceive('sendResetPasswordEmail')
            ->once()
            ->with(\Mockery::on(fn (Request $request) => $request->input('email') === 'john@example.com'))
            ->andReturn(true);

        $this->postJson('/api/forgot-password', ['email' => 'john@example.com'])
            ->assertOk()
            ->assertJsonStructure(['message']);
    }

    public function test_forgot_password_response_does_not_reveal_unknown_email(): void
    {
        $this->userService->shouldReceive('sendResetPasswordEmail')->andReturn(true)->once();
        $known = $this->postJson('/api/forgot-password', ['email' => 'john@example.com']);

        $this->userService->shouldReceive('sendResetPasswordEmail')->andReturn(false)->once();
        $unknown = $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com']);

        $known->assertOk();
        $unknown->assertOk();
        $this->assertSame($known->json(), $unknown->json());
    }

    public function test_forgot_password_requires_valid_email(): void
    {
        $this->userService->shouldNotReceive('sendResetPasswordEmail');

        $this->postJson('/api/forgot-password', ['email' => 'not-an-email'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_forgot_password_is_rate_limited(): void
    {
        $this->userService->shouldReceive('sendResetPasswordEmail')->andReturn(true);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/forgot-password', ['email' => 'john@example.com'])->assertOk();
        }

        $this->postJson('/api/forgot-password', ['email' => 'john@example.com'])->assertStatus(429);
    }

    public function test_reset_link_in_email_points_to_spa(): void
    {
        $user = User::factory()->make(['email' => 'john+test@example.com']);

        $url = (new ResetPassword('reset-token'))->toMail($user)->actionUrl;

        $this->assertSame(
            config('app.frontend_url').'/reset-password?token=reset-token&email=john%2Btest%40example.com',
            $url
        );
    }

    // ── reset password ───────────────────────────────────────────────────────

    private function validReset(array $overrides = []): array
    {
        return array_merge([
            'token' => 'reset-token',
            'email' => 'john@example.com',
            'password' => 'New-secret-passw0rd',
            'password_confirmation' => 'New-secret-passw0rd',
        ], $overrides);
    }

    public function test_reset_password_succeeds_with_valid_token(): void
    {
        $this->userService->shouldReceive('resetPassword')
            ->once()
            ->with(\Mockery::type(Request::class), 'reset-token')
            ->andReturn(true);

        $this->postJson('/api/reset-password', $this->validReset())
            ->assertOk()
            ->assertJsonStructure(['message']);
    }

    public function test_reset_password_fails_with_invalid_token(): void
    {
        $this->userService->shouldReceive('resetPassword')->once()->andReturn(false);

        $this->postJson('/api/reset-password', $this->validReset())
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_reset_password_requires_all_fields(): void
    {
        $this->userService->shouldNotReceive('resetPassword');

        $this->postJson('/api/reset-password', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['token', 'email', 'password']);
    }

    public function test_reset_password_rejects_mismatched_confirmation(): void
    {
        $this->userService->shouldNotReceive('resetPassword');

        $this->postJson('/api/reset-password', $this->validReset(['password_confirmation' => 'different']))
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }
}
