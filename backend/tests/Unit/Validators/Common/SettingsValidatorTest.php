<?php

namespace Tests\Unit\Validators\Common;

use App\Validators\Common\SettingsValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class SettingsValidatorTest extends TestCase
{
    private SettingsValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new SettingsValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    public function test_validate_new_passes_with_valid_name(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'Dark Mode']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_name(): void
    {
        $result = $this->validator->validateNew(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_when_name_exceeds_100_characters(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => str_repeat('a', 101)]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_passes_with_valid_id_and_name(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1, 'name' => 'Light Mode']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['name' => 'X']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_with_id_zero(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 0, 'name' => 'X']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_delete_fails_without_id(): void
    {
        $result = $this->validator->validateDelete(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_search_passes_with_query(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'dark']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }

    // validateSet

    public function test_validate_set_passes_with_valid_key_and_integer_value(): void
    {
        $result = $this->validator->validateSet(new Request(['key' => 'theme', 'value' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_set_fails_without_key(): void
    {
        $result = $this->validator->validateSet(new Request(['value' => 1]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_set_fails_without_value(): void
    {
        $result = $this->validator->validateSet(new Request(['key' => 'theme']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_set_fails_when_value_is_not_integer(): void
    {
        $result = $this->validator->validateSet(new Request(['key' => 'theme', 'value' => 'dark']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_set_fails_when_value_exceeds_10000(): void
    {
        $result = $this->validator->validateSet(new Request(['key' => 'theme', 'value' => 10001]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_set_fails_when_key_exceeds_100_characters(): void
    {
        $result = $this->validator->validateSet(new Request([
            'key'   => str_repeat('k', 101),
            'value' => 1,
        ]));

        $this->assertTrue($result['error']);
    }
}
