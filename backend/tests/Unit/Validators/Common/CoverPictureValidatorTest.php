<?php

namespace Tests\Unit\Validators\Common;

use App\Validators\Common\CoverPictureValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class CoverPictureValidatorTest extends TestCase
{
    private CoverPictureValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new CoverPictureValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    public function test_validate_new_passes_with_valid_name(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'My Cover']));

        $this->assertFalse($result['error']);
        $this->assertEquals('My Cover', $result['data']['name']);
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

    public function test_validate_new_passes_with_name_exactly_100_characters(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => str_repeat('a', 100)]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_passes_with_valid_id_and_name(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1, 'name' => 'Updated']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['name' => 'Updated']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_with_id_less_than_one(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 0, 'name' => 'Updated']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_without_name(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 5]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_delete_fails_without_id(): void
    {
        $result = $this->validator->validateDelete(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_delete_fails_with_non_integer_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 'abc']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_search_passes_with_valid_query(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'landscape']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_fails_when_query_exceeds_100_characters(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => str_repeat('x', 101)]));

        $this->assertTrue($result['error']);
    }
}
