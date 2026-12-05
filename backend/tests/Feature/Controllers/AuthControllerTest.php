<?php

namespace Tests\Feature\Controllers;

use App\Models\User;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Auth\IAuthValidator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
    }

    // loginPage

    // registerPage

    // register

    public function test_register_returns_error_when_register_is_disabled(): void
    {
        $this->mock(IConfigService::class)
            ->shouldReceive('getConfigValue')
            ->with('user.register.is_active')
            ->andReturn(false);

        $response = $this->post('/register', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }

    public function test_register_returns_validation_error_when_input_is_invalid(): void
    {
        $this->mock(IConfigService::class)
            ->shouldReceive('getConfigValue')
            ->with('user.register.is_active')
            ->andReturn(true);

        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateRegister')
            ->andReturn(['error' => true, 'data' => ['messages' => ['The email field is required.']]]);

        $response = $this->post('/register', []);

        $response->assertStatus(400);
    }

    public function test_register_returns_success_when_input_is_valid(): void
    {
        $user = User::factory()->make(['id' => 1]);

        $this->mock(IConfigService::class)
            ->shouldReceive('getConfigValue')
            ->with('user.register.is_active')
            ->andReturn(true);

        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateRegister')
            ->andReturn(['error' => false, 'data' => ['email' => 'new@example.com', 'password' => 'pass12345']]);

        $this->mock(IUserService::class)
            ->shouldReceive('create')
            ->andReturn($user);

        $response = $this->post('/register', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // login

    // forgotPassword

    public function test_forgot_password_returns_validation_error_when_email_missing(): void
    {
        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateForgotPassword')
            ->andReturn(['error' => true, 'data' => ['messages' => ['The email field is required.']]]);

        $response = $this->post('/forgot-password', []);

        $response->assertStatus(400);
    }

    public function test_forgot_password_returns_error_when_user_not_found(): void
    {
        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateForgotPassword')
            ->andReturn(['error' => false, 'data' => ['email' => 'ghost@example.com']]);

        $this->mock(IUserService::class)
            ->shouldReceive('getByEmail')
            ->andReturn(null);

        $response = $this->post('/forgot-password', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_forgot_password_returns_success_when_email_is_found(): void
    {
        $user = User::factory()->make();

        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateForgotPassword')
            ->andReturn(['error' => false, 'data' => ['email' => 'found@example.com']]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getByEmail')->andReturn($user);
        $userServiceMock->shouldReceive('sendResetPasswordEmail')->andReturn(true);

        $response = $this->post('/forgot-password', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // resetPassword

    public function test_reset_password_returns_validation_error_when_input_is_invalid(): void
    {
        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateResetPassword')
            ->andReturn(['error' => true, 'data' => ['messages' => ['Token is required.']]]);

        $response = $this->post('/reset-password', []);

        $response->assertStatus(400);
    }

    public function test_reset_password_returns_error_when_user_not_found(): void
    {
        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateResetPassword')
            ->andReturn(['error' => false, 'data' => ['email' => 'ghost@example.com', 'token' => 'abc']]);

        $this->mock(IUserService::class)
            ->shouldReceive('getByEmail')
            ->andReturn(null);

        $response = $this->post('/reset-password', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_reset_password_returns_success_when_email_is_found(): void
    {
        $user = User::factory()->make();

        $this->mock(IAuthValidator::class)
            ->shouldReceive('validateResetPassword')
            ->andReturn(['error' => false, 'data' => ['email' => 'found@example.com', 'token' => 'abc123']]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getByEmail')->andReturn($user);
        $userServiceMock->shouldReceive('resetPassword')->andReturn(true);

        $response = $this->post('/reset-password', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }
}
