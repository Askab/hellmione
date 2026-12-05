<?php

namespace Tests\Unit\Validators\User;

use App\Validators\Helpers\ValidatorHelper;
use App\Validators\User\UserValidator;
use Illuminate\Http\Request;
use Tests\TestCase;

class UserValidatorTest extends TestCase
{
    private UserValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new UserValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    // validateNew

    public function test_validate_new_passes_with_required_name_only(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => 'Alice']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_passes_with_all_optional_fields(): void
    {
        $result = $this->validator->validateNew(new Request([
            'name'                      => 'Alice',
            'title'                     => 'Developer',
            'profile_picture_id'        => 1,
            'profile_picture_border_id' => 0,
            'cover_picture_id'          => 2,
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_new_fails_without_name(): void
    {
        $result = $this->validator->validateNew(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_new_fails_when_name_exceeds_500_characters(): void
    {
        $result = $this->validator->validateNew(new Request(['name' => str_repeat('n', 501)]));

        $this->assertTrue($result['error']);
    }

    // validateUpdate

    public function test_validate_update_passes_with_name_only(): void
    {
        $result = $this->validator->validateUpdate(new Request(['name' => 'Bob']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_passes_with_status_text(): void
    {
        $result = $this->validator->validateUpdate(new Request([
            'name'        => 'Bob',
            'status_text' => 'Working from home',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_name(): void
    {
        $result = $this->validator->validateUpdate(new Request([]));

        $this->assertTrue($result['error']);
    }

    // validateDelete

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 10]));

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
        $result = $this->validator->validateSearch(new Request(['query' => 'alice']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_passes_without_query_because_nullable(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertFalse($result['error']);
    }

    // validatePasswordUpdate

    public function test_validate_password_update_passes_with_all_password_fields(): void
    {
        $result = $this->validator->validatePasswordUpdate(new Request([
            'current_password'          => 'oldpass123',
            'new_password'              => 'newpass456',
            'new_password_confirmation' => 'newpass456',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_password_update_fails_without_current_password(): void
    {
        $result = $this->validator->validatePasswordUpdate(new Request([
            'new_password'              => 'newpass456',
            'new_password_confirmation' => 'newpass456',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_password_update_fails_when_password_shorter_than_8_characters(): void
    {
        $result = $this->validator->validatePasswordUpdate(new Request([
            'current_password'          => 'short',
            'new_password'              => 'short',
            'new_password_confirmation' => 'short',
        ]));

        $this->assertTrue($result['error']);
    }

    // validateSendFriendRequest

    public function test_validate_send_friend_request_passes_with_valid_email(): void
    {
        $result = $this->validator->validateSendFriendRequest(new Request(['email' => 'friend@example.com']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_send_friend_request_fails_with_invalid_email(): void
    {
        $result = $this->validator->validateSendFriendRequest(new Request(['email' => 'not-email']));

        $this->assertTrue($result['error']);
    }

    // validateSendFriendRequestById / validateAcceptFriendRequest / validateDeclineFriendRequest

    public function test_validate_send_friend_request_by_id_passes_with_valid_user_id(): void
    {
        $result = $this->validator->validateSendFriendRequestById(new Request(['user_id' => 3]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_accept_friend_request_passes_with_valid_user_id(): void
    {
        $result = $this->validator->validateAcceptFriendRequest(new Request(['user_id' => 4]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_decline_friend_request_fails_without_user_id(): void
    {
        $result = $this->validator->validateDeclineFriendRequest(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_cancel_friend_request_fails_with_user_id_zero(): void
    {
        $result = $this->validator->validateCancelFriendRequest(new Request(['user_id' => 0]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_remove_friend_passes_with_valid_user_id(): void
    {
        $result = $this->validator->validateRemoveFriend(new Request(['user_id' => 7]));

        $this->assertFalse($result['error']);
    }

    // validateGetProfile

    public function test_validate_get_profile_passes_with_valid_user_id(): void
    {
        $result = $this->validator->validateGetProfile(new Request(['user_id' => 2]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_get_profile_fails_without_user_id(): void
    {
        $result = $this->validator->validateGetProfile(new Request([]));

        $this->assertTrue($result['error']);
    }
}
