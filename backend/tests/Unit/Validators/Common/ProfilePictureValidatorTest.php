<?php

namespace Tests\Unit\Validators\Common;

use App\Validators\Common\ProfilePictureValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class ProfilePictureValidatorTest extends TestCase
{
    private ProfilePictureValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new ProfilePictureValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    public function test_validate_new_passes_with_valid_name(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'Avatar']));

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
        $result = $this->validator->validateUpdate(new Request(['id' => 3, 'name' => 'New Avatar']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['name' => 'Updated']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_with_id_zero(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 0, 'name' => 'X']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_without_name(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 2]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_delete_fails_without_id(): void
    {
        $result = $this->validator->validateDelete(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_search_passes_with_query(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'portrait']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_fails_when_query_exceeds_100_characters(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => str_repeat('z', 101)]));

        $this->assertTrue($result['error']);
    }
}
