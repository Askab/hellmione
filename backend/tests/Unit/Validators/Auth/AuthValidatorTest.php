<?php

namespace Tests\Unit\Validators\Auth;

use App\Validators\Auth\AuthValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class AuthValidatorTest extends TestCase
{
    private AuthValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new AuthValidator(new ValidatorHelper());
    }

    // validateAuth

    public function test_validate_auth_passes_with_email_and_password(): void
    {
        $result = $this->validator->validateAuth(new Request([
            'email'    => 'user@example.com',
            'password' => 'secret123',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_auth_passes_with_optional_remember_me(): void
    {
        $result = $this->validator->validateAuth(new Request([
            'email'       => 'user@example.com',
            'password'    => 'secret123',
            'remember_me' => true,
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_auth_fails_without_email(): void
    {
        $result = $this->validator->validateAuth(new Request(['password' => 'secret']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_auth_fails_with_invalid_email_format(): void
    {
        $result = $this->validator->validateAuth(new Request([
            'email'    => 'not-an-email',
            'password' => 'secret',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_auth_fails_without_password(): void
    {
        $result = $this->validator->validateAuth(new Request(['email' => 'user@example.com']));

        $this->assertTrue($result['error']);
    }

    // validateForgotPassword

    public function test_validate_forgot_password_passes_with_valid_email(): void
    {
        $result = $this->validator->validateForgotPassword(new Request(['email' => 'user@example.com']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_forgot_password_fails_without_email(): void
    {
        $result = $this->validator->validateForgotPassword(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_forgot_password_fails_with_invalid_email(): void
    {
        $result = $this->validator->validateForgotPassword(new Request(['email' => 'bad']));

        $this->assertTrue($result['error']);
    }

    // validateResetPassword

    public function test_validate_reset_password_passes_with_all_required_fields(): void
    {
        $result = $this->validator->validateResetPassword(new Request([
            'email'            => 'user@example.com',
            'token'            => 'abc123token',
            'password'         => 'newpass',
            'password_confirm' => 'newpass',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_reset_password_fails_without_token(): void
    {
        $result = $this->validator->validateResetPassword(new Request([
            'email'            => 'user@example.com',
            'password'         => 'newpass',
            'password_confirm' => 'newpass',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_reset_password_fails_without_password_confirm(): void
    {
        $result = $this->validator->validateResetPassword(new Request([
            'email'    => 'user@example.com',
            'token'    => 'abc',
            'password' => 'newpass',
        ]));

        $this->assertTrue($result['error']);
    }

    // validateRegister

    public function test_validate_register_passes_with_all_required_fields(): void
    {
        $result = $this->validator->validateRegister(new Request([
            'name'             => 'Alice',
            'email'            => 'alice@example.com',
            'password'         => 'pass1234',
            'password_confirm' => 'pass1234',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_register_fails_without_name(): void
    {
        $result = $this->validator->validateRegister(new Request([
            'email'            => 'alice@example.com',
            'password'         => 'pass',
            'password_confirm' => 'pass',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_register_fails_with_invalid_email(): void
    {
        $result = $this->validator->validateRegister(new Request([
            'name'             => 'Alice',
            'email'            => 'not-email',
            'password'         => 'pass',
            'password_confirm' => 'pass',
        ]));

        $this->assertTrue($result['error']);
    }
}
