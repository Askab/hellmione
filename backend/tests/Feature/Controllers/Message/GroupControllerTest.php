<?php

namespace Tests\Feature\Controllers\Message;

use App\Models\Group;
use App\Models\Message;
use App\Models\User;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Message\IGroupValidator;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Tests\TestCase;

class GroupControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // getAll

    public function test_get_all_returns_groups_for_current_user(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('getUsersGroups')->andReturn(new EloquentCollection());

        $this->mock(IGroupValidator::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/group/all', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['data' => ['groups']]);
    }

    // getGroup

    public function test_get_group_returns_400_on_validation_error(): void
    {
        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateGet')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IGroupService::class);
        $this->mock(IUserService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/group/get', []);

        $response->assertStatus(400);
    }

    public function test_get_group_returns_404_when_group_not_found(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateGet')
            ->andReturn(['error' => false, 'data' => ['group_id' => 99]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('getById')->andReturn(null);

        $this->mock(IMessageService::class);

        $response = $this->post('/group/get', []);

        $response->assertStatus(404)->assertJsonPath('error', true);
    }

    public function test_get_group_returns_group_data_on_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        $group = new Group();
        $group->id = 5;
        $group->setAppends([]);

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateGet')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5]]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getCurrentUser')->andReturn($currentUser);
        $userServiceMock->shouldReceive('setLastGroupId')->with(5)->andReturn(true);

        $this->mock(IGroupService::class)
            ->shouldReceive('getById')->andReturn($group);

        $this->mock(IMessageService::class);

        $response = $this->post('/group/get', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['data' => ['group']]);
    }

    // createGroup

    public function test_create_group_returns_400_on_validation_error(): void
    {
        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_name required']]]);

        $this->mock(IGroupService::class);
        $this->mock(IUserService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/group/create', []);

        $response->assertStatus(400);
    }

    public function test_create_group_returns_group_on_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        $group = new Group();
        $group->id = 10;
        $group->setAppends([]);

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['group_name' => 'Dev Team', 'member_id' => [2, 3]]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('createGroupWithMembers')->andReturn($group);

        $this->mock(IMessageService::class);

        $response = $this->post('/group/create', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['data' => ['group']]);
    }

    // getGroupMembers

    public function test_get_group_members_returns_400_on_validation_error(): void
    {
        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateGetGroupMembers')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IGroupService::class);
        $this->mock(IUserService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/group/get-members', []);

        $response->assertStatus(400);
    }

    public function test_get_group_members_returns_400_when_user_is_not_a_member(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateGetGroupMembers')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('checkUserIsMember')->with(5, 1)->andReturn(false);

        $this->mock(IMessageService::class);

        $response = $this->post('/group/get-members', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_get_group_members_returns_members_list(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateGetGroupMembers')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $groupServiceMock = $this->mock(IGroupService::class);
        $groupServiceMock->shouldReceive('checkUserIsMember')->with(5, 1)->andReturn(true);
        $groupServiceMock->shouldReceive('getGroupMembers')->with(5)->andReturn(new EloquentCollection());

        $this->mock(IMessageService::class);

        $response = $this->post('/group/get-members', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // leave

    public function test_leave_returns_400_when_user_is_not_a_member(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateLeave')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('checkUserIsMember')->with(5, 1)->andReturn(false);

        $this->mock(IMessageService::class);

        $response = $this->post('/group/leave', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_leave_returns_success_when_removal_succeeds(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        $message = new Message();
        $message->id = 1;

        $this->mock(IGroupValidator::class)
            ->shouldReceive('validateLeave')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $groupServiceMock = $this->mock(IGroupService::class);
        $groupServiceMock->shouldReceive('checkUserIsMember')->with(5, 1)->andReturn(true);
        $groupServiceMock->shouldReceive('getGroupMemberIds')->with(5)->andReturn(collect([1, 2]));
        $groupServiceMock->shouldReceive('removeMember')->with(5, 1)->andReturn(true);

        $this->mock(IMessageService::class)
            ->shouldReceive('sendMessage')->andReturn($message);

        $response = $this->post('/group/leave', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }
}
