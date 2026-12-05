<?php

namespace Tests\Unit\Validators\Message;

use App\Validators\Helpers\ValidatorHelper;
use App\Validators\Message\MessageValidator;
use Illuminate\Http\Request;
use Tests\TestCase;

class MessageValidatorTest extends TestCase
{
    private MessageValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new MessageValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    // validateNew — message is nullable, group_id is required

    public function test_validate_new_passes_with_group_id_and_message(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_id' => 1,
            'message'  => 'Hello!',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_passes_without_message_because_nullable(): void
    {
        $result = $this->validator->validateNew(new Request(['group_id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_passes_with_optional_mentions_array(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_id' => 1,
            'message'  => 'Hey @user',
            'mentions' => [2, 3],
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_passes_with_optional_files_array(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_id' => 1,
            'message'  => 'See attachment',
            'files'    => [10, 11],
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_group_id(): void
    {
        $result = $this->validator->validateNew(new Request(['message' => 'Hi']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_when_message_exceeds_2000_characters(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_id' => 1,
            'message'  => str_repeat('x', 2001),
        ]));

        $this->assertTrue($result['error']);
    }

    // validateUpdate

    public function test_validate_update_passes_with_id_message_and_group_id(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'id'       => 5,
            'group_id' => 1,
            'message'  => 'Edited text',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'group_id' => 1,
            'message'  => 'Edit',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_without_message(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'id'       => 1,
            'group_id' => 1,
        ]));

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

    public function test_validate_search_passes_with_group_id(): void
    {
        $result = $this->validator->validateSearch(new Request(['group_id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_with_group_id_and_query(): void
    {
        $result = $this->validator->validateSearch(new Request(['group_id' => 2, 'query' => 'hello']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_fails_without_group_id(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'hello']));

        $this->assertTrue($result['error']);
    }

    // validatePin

    public function test_validate_pin_passes_with_message_id_and_group_id(): void
    {
        $result = $this->validator->validatePin(new Request(['message_id' => 1, 'group_id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_pin_fails_without_message_id(): void
    {
        $result = $this->validator->validatePin(new Request(['group_id' => 1]));

        $this->assertTrue($result['error']);
    }

    // validateDeleteAttachment

    public function test_validate_delete_attachment_passes_with_id_and_file_id(): void
    {
        $result = $this->validator->validateDeleteAttachment(new Request(['id' => 1, 'file_id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_delete_attachment_fails_without_file_id(): void
    {
        $result = $this->validator->validateDeleteAttachment(new Request(['id' => 1]));

        $this->assertTrue($result['error']);
    }

    // validateScroll

    public function test_validate_scroll_passes_with_group_id_and_last_message_id(): void
    {
        $result = $this->validator->validateScroll(new Request(['group_id' => 1, 'last_message_id' => 50]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_scroll_fails_without_last_message_id(): void
    {
        $result = $this->validator->validateScroll(new Request(['group_id' => 1]));

        $this->assertTrue($result['error']);
    }

    // validateSeenNow / validateTyping

    public function test_validate_seen_now_passes_with_group_id(): void
    {
        $result = $this->validator->validateSeenNow(new Request(['group_id' => 4]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_seen_now_fails_without_group_id(): void
    {
        $result = $this->validator->validateSeenNow(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_typing_passes_with_group_id(): void
    {
        $result = $this->validator->validateTyping(new Request(['group_id' => 3]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_typing_fails_without_group_id(): void
    {
        $result = $this->validator->validateTyping(new Request([]));

        $this->assertTrue($result['error']);
    }
}
