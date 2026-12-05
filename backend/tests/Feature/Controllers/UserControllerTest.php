<?php

namespace Tests\Feature\Controllers;

use App\Models\User;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\User\IUserValidator;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Tests\TestCase;

class UserControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // getProfile

    public function test_get_profile_returns_400_on_validation_error(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validateGetProfile')
            ->andReturn(['error' => true, 'data' => ['messages' => ['user_id required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/user/profile', []);

        $response->assertStatus(400);
    }

    public function test_get_profile_returns_user_data(): void
    {
        $otherUser = User::factory()->make(['id' => 5]);
        $otherUser->setAppends([]);

        $this->mock(IUserValidator::class)
            ->shouldReceive('validateGetProfile')
            ->andReturn(['error' => false, 'data' => ['user_id' => 5]]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getById')->with(5)->andReturn($otherUser);
        // getUsersMutualFriends returns Eloquent Collection
        $userServiceMock->shouldReceive('getUsersMutualFriends')->with(5)->andReturn(new EloquentCollection());
        // getFriendStatus returns UsersUsersConnection|null
        $userServiceMock->shouldReceive('getFriendStatus')->with(5)->andReturn(null);

        // getMutualGroups returns Eloquent Collection
        $this->mock(IGroupService::class)
            ->shouldReceive('getMutualGroups')->with(5)->andReturn(new EloquentCollection());

        $response = $this->post('/user/profile', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['data' => ['user']]);
    }

    // getFriends

    public function test_get_friends_returns_friends_list(): void
    {
        // getUsersFriends returns Support\Collection
        $this->mock(IUserService::class)
            ->shouldReceive('getUsersFriends')->andReturn(collect([]));

        $this->mock(IUserValidator::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/user/friends', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // sendFriendRequestById

    public function test_send_friend_request_by_id_returns_400_on_validation_error(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validateSendFriendRequestById')
            ->andReturn(['error' => true, 'data' => ['messages' => ['user_id required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/user/send-friend-request-by-id', []);

        $response->assertStatus(400);
    }

    public function test_send_friend_request_by_id_returns_400_when_user_not_found(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validateSendFriendRequestById')
            ->andReturn(['error' => false, 'data' => ['user_id' => 99]]);

        // sendFriendRequestById returns bool
        $this->mock(IUserService::class)
            ->shouldReceive('sendFriendRequestById')->with(99)->andReturn(false);

        $this->mock(IGroupService::class);

        $response = $this->post('/user/send-friend-request-by-id', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_send_friend_request_by_id_returns_success(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validateSendFriendRequestById')
            ->andReturn(['error' => false, 'data' => ['user_id' => 2]]);

        // sendFriendRequestById returns bool
        $this->mock(IUserService::class)
            ->shouldReceive('sendFriendRequestById')->with(2)->andReturn(true);

        $this->mock(IGroupService::class);

        $response = $this->post('/user/send-friend-request-by-id', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // update

    public function test_update_returns_400_on_validation_error(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validateUpdate')
            ->andReturn(['error' => true, 'data' => ['messages' => ['name required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/user/update', []);

        $response->assertStatus(400);
    }

    public function test_update_returns_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IUserValidator::class)
            ->shouldReceive('validateUpdate')
            ->andReturn(['error' => false, 'data' => ['name' => 'New Name']]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getCurrentUser')->andReturn($currentUser);
        // IUserService::update returns bool
        $userServiceMock->shouldReceive('update')->with(1, ['name' => 'New Name'])->andReturn(true);

        $this->mock(IGroupService::class);

        $response = $this->post('/user/update', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // passwordUpdate

    public function test_password_update_returns_400_on_validation_error(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validatePasswordUpdate')
            ->andReturn(['error' => true, 'data' => ['messages' => ['current_password required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/user/password/update', []);

        $response->assertStatus(400);
    }

    public function test_password_update_returns_400_with_error_code_1_for_wrong_current_password(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validatePasswordUpdate')
            ->andReturn(['error' => false, 'data' => ['current_password' => 'wrong', 'new_password' => 'new123456', 'new_password_confirmation' => 'new123456']]);

        // IUserService::updatePassword returns int: 1=wrong current, 2=same, 3=mismatch, 4=db error, 0=success
        $this->mock(IUserService::class)
            ->shouldReceive('updatePassword')->andReturn(1);

        $this->mock(IGroupService::class);

        $response = $this->post('/user/password/update', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_password_update_returns_400_with_error_code_2_for_same_password(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validatePasswordUpdate')
            ->andReturn(['error' => false, 'data' => []]);

        $this->mock(IUserService::class)
            ->shouldReceive('updatePassword')->andReturn(2);

        $this->mock(IGroupService::class);

        $response = $this->post('/user/password/update', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_password_update_returns_success_when_password_is_changed(): void
    {
        $this->mock(IUserValidator::class)
            ->shouldReceive('validatePasswordUpdate')
            ->andReturn(['error' => false, 'data' => []]);

        // 0 = success (none of the error codes 1/2/3/4)
        $this->mock(IUserService::class)
            ->shouldReceive('updatePassword')->andReturn(0);

        $this->mock(IGroupService::class);

        $response = $this->post('/user/password/update', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }
}
