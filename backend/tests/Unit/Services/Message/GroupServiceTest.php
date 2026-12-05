<?php

namespace Tests\Unit\Services\Message;

use App\Models\Group;
use App\Models\User;
use App\Repositories\Interfaces\Message\IGroupRepository;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Interfaces\User\IUserService;
use App\Services\Message\GroupService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Support\Facades\Event;
use Mockery;
use Tests\TestCase;

class GroupServiceTest extends TestCase
{
    private IGroupRepository $repository;
    private IProfilePictureService $profilePictureService;
    private IUserService $userService;
    private GroupService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository            = Mockery::mock(IGroupRepository::class);
        $this->profilePictureService = Mockery::mock(IProfilePictureService::class);
        $this->userService           = Mockery::mock(IUserService::class);
        $this->service = new GroupService(
            $this->repository,
            $this->profilePictureService,
            $this->userService
        );
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAll')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAll());
    }

    public function test_get_users_groups_delegates_to_repository(): void
    {
        $collection = new Collection();
        $params = ['user_id' => 1];
        $this->repository->shouldReceive('getUsersGroups')->with($params)->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getUsersGroups($params));
    }

    public function test_get_all_by_user_id_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAllByUserId')->with(['user_id' => 1], [])->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAllByUserId(['user_id' => 1]));
    }

    public function test_get_all_paginate_delegates_to_repository(): void
    {
        $paginator = Mockery::mock(LengthAwarePaginator::class);
        $this->repository->shouldReceive('getAllPaginate')->with(['page' => 1], [])->once()->andReturn($paginator);

        $this->assertSame($paginator, $this->service->getAllPaginate(['page' => 1]));
    }

    public function test_get_by_id_delegates_to_repository(): void
    {
        $group = new Group();
        $this->repository->shouldReceive('getById')->with(1, [])->once()->andReturn($group);

        $this->assertSame($group, $this->service->getById(1));
    }

    public function test_get_group_members_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getGroupMembers')->with(2)->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getGroupMembers(2));
    }

    public function test_get_group_member_ids_delegates_to_repository(): void
    {
        $ids = collect([1, 2, 3]);
        $this->repository->shouldReceive('getGroupMemberIds')->with(2)->once()->andReturn($ids);

        $this->assertSame($ids, $this->service->getGroupMemberIds(2));
    }

    public function test_check_user_is_member_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('checkUserIsMember')->with(1, 5)->andReturn(true);

        $this->assertTrue($this->service->checkUserIsMember(1, 5));
    }

    public function test_get_mutual_groups_passes_current_user_id(): void
    {
        $user = new User();
        $user->id = 10;
        $this->userService->shouldReceive('getCurrentUser')->andReturn($user);

        $collection = new Collection();
        $this->repository->shouldReceive('getMutualGroups')->with(10, 20)->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getMutualGroups(20));
    }

    public function test_create_returns_group_on_success(): void
    {
        $group = new Group();
        $this->repository->shouldReceive('create')->with(['name' => 'Test'])->andReturn($group);

        $this->assertSame($group, $this->service->create(['name' => 'Test']));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['name' => 'Test']));
    }

    public function test_get_or_create_group_calls_profile_picture_refresh_when_picture_id_provided(): void
    {
        $group = new Group();
        $group->id = 5;

        $data = [
            'name' => 'Group',
            'profile_picture_id' => '2',
            'profile_picture_border_id' => 0,
        ];

        $this->repository->shouldReceive('getOrCreateGroup')->with($data, [1, 2])->andReturn($group);
        $this->profilePictureService->shouldReceive('refresh')->once()->with(Mockery::on(function ($arg) {
            return $arg['file_id'] === 2 && $arg['profile_pictureable_id'] === 5;
        }));

        $this->assertSame($group, $this->service->getOrCreateGroup($data, [1, 2]));
    }

    public function test_get_or_create_group_skips_profile_picture_when_no_id(): void
    {
        $group = new Group();
        $group->id = 5;
        $data = ['name' => 'Group'];

        $this->repository->shouldReceive('getOrCreateGroup')->with($data, [])->andReturn($group);
        $this->profilePictureService->shouldNotReceive('refresh');

        $this->assertSame($group, $this->service->getOrCreateGroup($data, []));
    }

    public function test_create_group_with_members_calls_profile_picture_refresh_when_picture_id_provided(): void
    {
        $group = new Group();
        $group->id = 7;

        $data = [
            'name' => 'Group',
            'profile_picture_id' => '3',
        ];

        $this->repository->shouldReceive('createGroupWithMembers')->with($data, [1])->andReturn($group);
        $this->profilePictureService->shouldReceive('refresh')->once()->with(Mockery::on(function ($arg) {
            return $arg['file_id'] === 3 && $arg['profile_pictureable_id'] === 7;
        }));

        $this->assertSame($group, $this->service->createGroupWithMembers($data, [1]));
    }

    public function test_refresh_last_read_at_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('refreshLastReadAt')->with(1, 5)->andReturn(true);

        $this->assertTrue($this->service->refreshLastReadAt(1, 5));
    }

    public function test_update_fires_websocket_events_to_all_members_on_success(): void
    {
        Event::fake();

        $memberIds = collect([1, 2, 3]);
        $this->repository->shouldReceive('update')->with(1, Mockery::any())->andReturn(true);
        $this->repository->shouldReceive('getGroupMemberIds')->with(1)->andReturn($memberIds);

        $this->assertTrue($this->service->update(1, ['name' => 'Updated']));
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 3);
    }

    public function test_update_returns_false_when_repository_fails(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['name' => 'Updated']));
    }

    public function test_update_refreshes_profile_picture_when_id_provided(): void
    {
        Event::fake();

        $memberIds = collect([1]);
        $data = ['name' => 'G', 'profile_picture_id' => '4'];

        $this->repository->shouldReceive('update')->with(1, $data)->andReturn(true);
        $this->repository->shouldReceive('getGroupMemberIds')->andReturn($memberIds);
        $this->profilePictureService->shouldReceive('refresh')->once()->with(Mockery::on(function ($arg) {
            return $arg['file_id'] === 4 && $arg['profile_pictureable_id'] === 1;
        }));

        $this->assertTrue($this->service->update(1, $data));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(3)->andReturn(true);

        $this->assertTrue($this->service->delete(3));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(3));
    }

    public function test_add_member_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('addMember')->with(1, 5)->andReturn(true);

        $this->assertTrue($this->service->addMember(1, 5));
    }

    public function test_remove_member_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('removeMember')->with(1, 5)->andReturn(true);

        $this->assertTrue($this->service->removeMember(1, 5));
    }

    public function test_add_member_mass_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('addMemberMass')->with(1, [2, 3])->andReturn(true);

        $this->assertTrue($this->service->addMemberMass(1, [2, 3]));
    }

    public function test_remove_member_mass_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('removeMemberMass')->with(1, [2, 3])->andReturn(true);

        $this->assertTrue($this->service->removeMemberMass(1, [2, 3]));
    }

    public function test_delete_messages_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('deleteMessages')->with(1, 5)->andReturn(true);

        $this->assertTrue($this->service->deleteMessages(1, 5));
    }

    public function test_get_only_group_ids_and_names_delegates_to_repository(): void
    {
        $collection = collect([]);
        $this->repository->shouldReceive('getOnlyGroupIdsAndNames')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getOnlyGroupIdsAndNames());
    }

    public function test_get_members_who_can_join_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getMembersWhoCanJoin')->with(2)->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getMembersWhoCanJoin(2));
    }

    public function test_get_user_mention_count_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('getUserMentionCount')->with(1, 5)->andReturn(3);

        $this->assertEquals(3, $this->service->getUserMentionCount(1, 5));
    }

    public function test_get_pinned_messages_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getPinnedMessages')->with(['group_id' => 1])->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getPinnedMessages(['group_id' => 1]));
    }

    public function test_get_files_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getFiles')->with(1)->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getFiles(1));
    }

    public function test_get_the_freshest_group_delegates_to_repository(): void
    {
        $group = new Group();
        $this->repository->shouldReceive('getTheFreshestGroup')->with(['user_id' => 1])->once()->andReturn($group);

        $this->assertSame($group, $this->service->getTheFreshestGroup(['user_id' => 1]));
    }
}
