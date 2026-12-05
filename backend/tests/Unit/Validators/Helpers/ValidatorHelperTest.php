<?php

namespace Tests\Unit\Validators\Helpers;

use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ValidatorHelperTest extends TestCase
{
    private ValidatorHelper $helper;

    protected function setUp(): void
    {
        parent::setUp();
        $this->helper = new ValidatorHelper();
    }

    public function test_validate_returns_error_false_and_validated_data_when_rules_pass(): void
    {
        $request = new Request(['name' => 'John', 'age' => 25]);

        $result = $this->helper->validate($request, [
            'name' => 'required|string|max:100',
            'age'  => 'required|integer|min:0',
        ]);

        $this->assertFalse($result['error']);
        $this->assertEquals('John', $result['data']['name']);
        $this->assertEquals(25, $result['data']['age']);
    }

    public function test_validate_returns_error_true_when_required_field_is_missing(): void
    {
        $request = new Request([]);

        $result = $this->helper->validate($request, [
            'name' => 'required|string',
        ]);

        $this->assertTrue($result['error']);
        $this->assertIsArray($result['data']);
        $this->assertNotEmpty($result['data']);
    }

    public function test_validate_returns_error_true_when_type_rule_fails(): void
    {
        $request = new Request(['age' => 'not-a-number']);

        $result = $this->helper->validate($request, [
            'age' => 'required|integer',
        ]);

        $this->assertTrue($result['error']);
    }

    public function test_validate_returns_error_true_when_max_length_is_exceeded(): void
    {
        $request = new Request(['name' => str_repeat('a', 101)]);

        $result = $this->helper->validate($request, [
            'name' => 'required|string|max:100',
        ]);

        $this->assertTrue($result['error']);
    }

    public function test_validate_passes_nullable_field_when_absent(): void
    {
        $request = new Request(['name' => 'John']);

        $result = $this->helper->validate($request, [
            'name'     => 'required|string',
            'optional' => 'nullable|string',
        ]);

        $this->assertFalse($result['error']);
    }

    public function test_validate_returns_only_validated_fields_and_strips_extra_input(): void
    {
        $request = new Request(['name' => 'John', 'extra' => 'ignored']);

        $result = $this->helper->validate($request, [
            'name' => 'required|string',
        ]);

        $this->assertFalse($result['error']);
        $this->assertArrayHasKey('name', $result['data']);
        $this->assertArrayNotHasKey('extra', $result['data']);
    }

    public function test_validate_error_data_contains_error_messages_as_strings(): void
    {
        $request = new Request([]);

        $result = $this->helper->validate($request, [
            'email' => 'required|email',
            'age'   => 'required|integer',
        ]);

        $this->assertTrue($result['error']);
        foreach ($result['data'] as $msg) {
            $this->assertIsString($msg);
        }
    }

    public function test_validate_passes_email_rule_with_valid_email(): void
    {
        $request = new Request(['email' => 'user@example.com']);

        $result = $this->helper->validate($request, [
            'email' => 'required|email',
        ]);

        $this->assertFalse($result['error']);
    }

    public function test_validate_fails_email_rule_with_invalid_email(): void
    {
        $request = new Request(['email' => 'not-an-email']);

        $result = $this->helper->validate($request, [
            'email' => 'required|email',
        ]);

        $this->assertTrue($result['error']);
    }

    public function test_validate_or_fail_returns_only_validated_data(): void
    {
        $request = Request::create('/', 'POST', ['name' => 'John', 'extra' => 'ignored']);

        $this->assertSame(['name' => 'John'], $this->helper->validateOrFail($request, ['name' => 'required|string']));
    }

    public function test_validate_or_fail_throws_with_field_keyed_errors(): void
    {
        $request = Request::create('/', 'POST', []);

        try {
            $this->helper->validateOrFail($request, ['name' => 'required']);
            $this->fail('ValidationException was not thrown');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('name', $e->errors());
        }
    }
}
