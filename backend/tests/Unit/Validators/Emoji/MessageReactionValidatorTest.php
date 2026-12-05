<?php

namespace Tests\Unit\Validators\Emoji;

use App\Validators\Emoji\MessageReactionValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class MessageReactionValidatorTest extends TestCase
{
    private MessageReactionValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new MessageReactionValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    // validateNew / validateUpdate / validateDelete

    public function test_validate_new_passes_with_valid_name(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'thumbsup']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_name(): void
    {
        $result = $this->validator->validateNew(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_passes_with_valid_id_and_name(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1, 'name' => 'heart']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['name' => 'heart']));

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

    // validateToggle

    public function test_validate_toggle_passes_with_message_id_group_id_and_emoji(): void
    {
        $result = $this->validator->validateToggle(new Request([
            'message_id' => 10,
            'group_id'   => 2,
            'emoji'      => '😀',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_toggle_fails_without_message_id(): void
    {
        $result = $this->validator->validateToggle(new Request([
            'group_id' => 2,
            'emoji'    => '😀',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_toggle_fails_without_group_id(): void
    {
        $result = $this->validator->validateToggle(new Request([
            'message_id' => 1,
            'emoji'      => '❤️',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_toggle_fails_without_emoji(): void
    {
        $result = $this->validator->validateToggle(new Request([
            'message_id' => 1,
            'group_id'   => 1,
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_toggle_fails_when_emoji_exceeds_10_characters(): void
    {
        $result = $this->validator->validateToggle(new Request([
            'message_id' => 1,
            'group_id'   => 1,
            'emoji'      => str_repeat('x', 11),
        ]));

        $this->assertTrue($result['error']);
    }

    // validateGetReactions

    public function test_validate_get_reactions_passes_with_message_id(): void
    {
        $result = $this->validator->validateGetReactions(new Request(['message_id' => 7]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_reactions_fails_without_message_id(): void
    {
        $result = $this->validator->validateGetReactions(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_get_reactions_fails_when_message_id_is_zero(): void
    {
        $result = $this->validator->validateGetReactions(new Request(['message_id' => 0]));

        $this->assertTrue($result['error']);
    }

    // validateSearch

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }
}
