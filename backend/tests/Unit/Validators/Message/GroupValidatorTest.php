<?php

namespace Tests\Unit\Validators\Message;

use App\Validators\Helpers\ValidatorHelper;
use App\Validators\Message\GroupValidator;
use Illuminate\Http\Request;
use Tests\TestCase;

class GroupValidatorTest extends TestCase
{
    private GroupValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new GroupValidator(new ValidatorHelper());
    }

    // validateGet

    public function test_validate_get_passes_with_group_id(): void
    {
        $result = $this->validator->validateGet(new Request(['group_id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_fails_without_group_id(): void
    {
        $result = $this->validator->validateGet(new Request([]));

        $this->assertTrue($result['error']);
    }

    // validateNew

    public function test_validate_new_passes_with_group_name_and_member_ids(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_name' => 'Dev Team',
            'member_id'  => [1, 2, 3],
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_passes_with_all_optional_fields(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_name'         => 'Dev Team',
            'group_title'        => 'Internal',
            'group_description'  => 'Our development group',
            'profile_picture_id' => 0,
            'member_id'          => [1],
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_group_name(): void
    {
        $result = $this->validator->validateNew(new Request(['member_id' => [1]]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_creates_empty_group_for_single_member(): void
    {
        $result = $this->validator->validateNew(new Request(['group_name' => 'Team']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_when_group_name_exceeds_200_characters(): void
    {
        $result = $this->validator->validateNew(new Request([
            'group_name' => str_repeat('g', 201),
            'member_id'  => [1],
        ]));

        $this->assertTrue($result['error']);
    }

    // validateUpdate

    public function test_validate_update_passes_with_required_fields(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'id'         => 1,
            'group_name' => 'Updated Team',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['group_name' => 'X']));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_without_group_name(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1]));

        $this->assertTrue($result['error']);
    }

    // validateDelete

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

    // validateSearch

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_with_query(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'dev']));

        $this->assertFalse($result['error']);
    }

    // validateGetOrCreateConversation

    public function test_validate_get_or_create_conversation_passes_with_member_id_array(): void
    {
        $result = $this->validator->validateGetOrCreateConversation(new Request(['member_id' => [2, 5]]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_or_create_conversation_fails_without_member_id(): void
    {
        $result = $this->validator->validateGetOrCreateConversation(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_get_or_create_conversation_fails_when_member_id_is_not_array(): void
    {
        $result = $this->validator->validateGetOrCreateConversation(new Request(['member_id' => 1]));

        $this->assertTrue($result['error']);
    }

    // validateGetPinnedMessages / validateGetGroupMembers / validateGetMembersWhoCanJoin

    public function test_validate_get_pinned_messages_passes_with_group_id(): void
    {
        $result = $this->validator->validateGetPinnedMessages(new Request(['group_id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_group_members_passes_with_group_id(): void
    {
        $result = $this->validator->validateGetGroupMembers(new Request(['group_id' => 3]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_members_who_can_join_fails_without_group_id(): void
    {
        $result = $this->validator->validateGetMembersWhoCanJoin(new Request([]));

        $this->assertTrue($result['error']);
    }

    // validateAddMembers / validateRemoveMembers

    public function test_validate_add_members_passes_with_group_id_and_user_ids(): void
    {
        $result = $this->validator->validateAddMembers(new Request([
            'group_id' => 1,
            'user_ids' => [2, 3],
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_add_members_fails_without_user_ids(): void
    {
        $result = $this->validator->validateAddMembers(new Request(['group_id' => 1]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_remove_members_passes_with_group_id_and_user_ids(): void
    {
        $result = $this->validator->validateRemoveMembers(new Request([
            'group_id' => 1,
            'user_ids' => [4],
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_remove_members_fails_without_group_id(): void
    {
        $result = $this->validator->validateRemoveMembers(new Request(['user_ids' => [1]]));

        $this->assertTrue($result['error']);
    }

    // validateLeave / validateDeleteMessages / validateGetFiles

    public function test_validate_leave_passes_with_group_id(): void
    {
        $result = $this->validator->validateLeave(new Request(['group_id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_leave_fails_without_group_id(): void
    {
        $result = $this->validator->validateLeave(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_delete_messages_passes_with_group_id(): void
    {
        $result = $this->validator->validateDeleteMessages(new Request(['group_id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_files_passes_with_group_id(): void
    {
        $result = $this->validator->validateGetFiles(new Request(['group_id' => 5]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_files_fails_without_group_id(): void
    {
        $result = $this->validator->validateGetFiles(new Request([]));

        $this->assertTrue($result['error']);
    }
}
