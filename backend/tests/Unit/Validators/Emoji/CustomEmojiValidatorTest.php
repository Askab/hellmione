<?php

namespace Tests\Unit\Validators\Emoji;

use App\Validators\Emoji\CustomEmojiValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class CustomEmojiValidatorTest extends TestCase
{
    private CustomEmojiValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new CustomEmojiValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    // validateNew

    public function test_validate_new_passes_with_name_and_file_id(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'laughing', 'file_id' => 5]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_name(): void
    {
        $result = $this->validator->validateNew(new Request(['file_id' => 1]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_without_file_id(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'laughing']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_when_file_id_is_zero(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'laughing', 'file_id' => 0]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_when_name_exceeds_100_characters(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name'    => str_repeat('e', 101),
            'file_id' => 1,
        ]));

        $this->assertTrue($result['error']);
    }

    // validateUpdate

    public function test_validate_update_passes_with_valid_id_name_and_file_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1, 'name' => 'updated', 'file_id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['name' => 'x', 'file_id' => 1]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_without_file_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1, 'name' => 'x']));

        $this->assertTrue($result['error']);
    }

    // validateDelete

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 3]));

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
        $result = $this->validator->validateSearch(new Request(['query' => 'laugh']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_fails_when_query_exceeds_100_characters(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => str_repeat('e', 101)]));

        $this->assertTrue($result['error']);
    }
}
