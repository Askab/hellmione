<?php

namespace Tests\Unit\Validators\Customize;

use App\Validators\Customize\ThemeValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class ThemeValidatorTest extends TestCase
{
    private ThemeValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new ThemeValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    // validateNew

    public function test_validate_new_passes_with_valid_name_and_json_data(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name' => 'Ocean Blue',
            'data' => '{"primary":"#0077b6"}',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_name(): void
    {
        $result = $this->validator->validateNew(new Request([
            'data' => '{}',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_without_data(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name' => 'Ocean Blue',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_with_invalid_json_data(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name' => 'Ocean Blue',
            'data' => 'not-json',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_passes_with_empty_json_object(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name' => 'Minimal',
            'data' => '{}',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_when_name_exceeds_100_characters(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name' => str_repeat('t', 101),
            'data' => '{}',
        ]));

        $this->assertTrue($result['error']);
    }

    // validateUpdate

    public function test_validate_update_passes_with_valid_id_name_and_data(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'id'   => 1,
            'name' => 'Forest Green',
            'data' => '{"secondary":"#2d6a4f"}',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'name' => 'X',
            'data' => '{}',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_with_invalid_json_data(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'id'   => 1,
            'name' => 'X',
            'data' => '{broken',
        ]));

        $this->assertTrue($result['error']);
    }

    // validateSetActive

    public function test_validate_set_active_passes_with_valid_id(): void
    {
        $result = $this->validator->validateSetActive(new Request(['id' => 3]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_set_active_fails_without_id(): void
    {
        $result = $this->validator->validateSetActive(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_set_active_fails_with_id_below_minimum(): void
    {
        $result = $this->validator->validateSetActive(new Request(['id' => 0]));

        $this->assertTrue($result['error']);
    }

    // validateDelete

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

    // validateSearch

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
}
