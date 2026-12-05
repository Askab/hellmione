<?php

namespace Tests\Unit\Repositories\Message;

use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Models\User;
use App\Repositories\Message\GroupRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GroupRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private GroupRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new GroupRepository();
    }

    private function makeUser(): User
    {
        return User::factory()->create();
    }

    private function makeGroup(int $creatorId, array $overrides = []): Group
    {
        return Group::create(array_merge([
            'creator_id' => $creatorId,
            'name' => 'Test Group',
            'type' => 2,
        ], $overrides));
    }

    private function joinGroup(int $groupId, int $userId): GroupsUsersConnection
    {
        return GroupsUsersConnection::create([
            'group_id' => $groupId,
            'user_id' => $userId,
            'joined_at' => now(),
        ]);
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_groups(): void
    {
        $user = $this->makeUser();
        $this->makeGroup($user->id);
        $this->makeGroup($user->id);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_group_and_returns_entity(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->create([
            'creator_id' => $user->id,
            'name' => 'My Group',
            'type' => 2,
        ]);

        $this->assertInstanceOf(Group::class, $result);
        $this->assertDatabaseHas('groups', ['name' => 'My Group']);
    }

    public function test_get_by_id_returns_group_when_user_is_member(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $result = $this->repository->getById($group->id, ['additional' => ['userId' => $user->id]]);

        $this->assertNotNull($result);
        $this->assertEquals($group->id, $result->id);
    }

    public function test_get_by_id_returns_null_when_user_is_not_member(): void
    {
        $owner = $this->makeUser();
        $stranger = $this->makeUser();
        $this->actingAs($owner);
        $group = $this->makeGroup($owner->id);
        $this->joinGroup($group->id, $owner->id);

        $result = $this->repository->getById($group->id, ['additional' => ['userId' => $stranger->id]]);

        $this->assertNull($result);
    }

    public function test_create_group_with_members_creates_group_and_attaches_members(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $this->actingAs($user1);

        $result = $this->repository->createGroupWithMembers([
            'creator_id' => $user1->id,
            'name' => 'New Group',
            'type' => 2,
        ], [$user1->id, $user2->id]);

        $this->assertNotNull($result);
        $this->assertDatabaseHas('groups', ['name' => 'New Group']);
        $this->assertDatabaseHas('groups_users_connections', ['user_id' => $user1->id]);
        $this->assertDatabaseHas('groups_users_connections', ['user_id' => $user2->id]);
    }

    public function test_get_group_members_returns_all_members(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $this->actingAs($user1);
        $group = $this->makeGroup($user1->id);
        $this->joinGroup($group->id, $user1->id);
        $this->joinGroup($group->id, $user2->id);

        $result = $this->repository->getGroupMembers($group->id);

        $this->assertCount(2, $result);
    }

    public function test_get_group_member_ids_returns_collection_of_ids(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $this->actingAs($user1);
        $group = $this->makeGroup($user1->id);
        $this->joinGroup($group->id, $user1->id);
        $this->joinGroup($group->id, $user2->id);

        $result = $this->repository->getGroupMemberIds($group->id);

        $this->assertCount(2, $result);
        $this->assertContains($user1->id, $result);
        $this->assertContains($user2->id, $result);
    }

    public function test_check_user_is_member_returns_true_for_member(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $this->assertTrue($this->repository->checkUserIsMember($group->id, $user->id));
    }

    public function test_check_user_is_member_returns_false_for_non_member(): void
    {
        $owner = $this->makeUser();
        $stranger = $this->makeUser();
        $this->actingAs($owner);
        $group = $this->makeGroup($owner->id);
        $this->joinGroup($group->id, $owner->id);

        $this->assertFalse($this->repository->checkUserIsMember($group->id, $stranger->id));
    }

    public function test_add_member_creates_connection_record(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user->id);

        $result = $this->repository->addMember($group->id, $user->id);

        $this->assertTrue($result);
        $this->assertDatabaseHas('groups_users_connections', [
            'group_id' => $group->id,
            'user_id' => $user->id,
        ]);
    }

    public function test_add_member_mass_creates_connections_for_all_users(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $group = $this->makeGroup($user1->id);

        $result = $this->repository->addMemberMass($group->id, [$user1->id, $user2->id]);

        $this->assertTrue($result);
        $this->assertDatabaseHas('groups_users_connections', ['group_id' => $group->id, 'user_id' => $user1->id]);
        $this->assertDatabaseHas('groups_users_connections', ['group_id' => $group->id, 'user_id' => $user2->id]);
    }

    public function test_remove_member_deletes_connection_record(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $result = $this->repository->removeMember($group->id, $user->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('groups_users_connections', [
            'group_id' => $group->id,
            'user_id' => $user->id,
        ]);
    }

    public function test_remove_member_mass_deletes_all_given_connections(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $group = $this->makeGroup($user1->id);
        $this->joinGroup($group->id, $user1->id);
        $this->joinGroup($group->id, $user2->id);

        $this->repository->removeMemberMass($group->id, [$user1->id, $user2->id]);

        $this->assertDatabaseMissing('groups_users_connections', ['group_id' => $group->id, 'user_id' => $user1->id]);
        $this->assertDatabaseMissing('groups_users_connections', ['group_id' => $group->id, 'user_id' => $user2->id]);
    }

    public function test_refresh_last_read_at_updates_pivot_for_user(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $result = $this->repository->refreshLastReadAt($group->id, $user->id);

        $this->assertTrue($result);

        $connection = GroupsUsersConnection::where('group_id', $group->id)
            ->where('user_id', $user->id)
            ->first();
        $this->assertNotNull($connection->last_read_at);
    }

    public function test_refresh_last_read_at_returns_false_when_user_not_member(): void
    {
        $owner = $this->makeUser();
        $stranger = $this->makeUser();
        $this->actingAs($owner);
        $group = $this->makeGroup($owner->id);
        $this->joinGroup($group->id, $owner->id);

        $result = $this->repository->refreshLastReadAt($group->id, $stranger->id);

        $this->assertFalse($result);
    }

    public function test_delete_messages_updates_last_deleted_at(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $result = $this->repository->deleteMessages($group->id, $user->id);

        $this->assertTrue($result);

        $connection = GroupsUsersConnection::where('group_id', $group->id)
            ->where('user_id', $user->id)
            ->first();
        $this->assertNotNull($connection->last_deleted_at);
    }

    public function test_get_pinned_messages_returns_pinned_items_for_group(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user->id);
        $message = Message::create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'Pinned',
        ]);

        MessagePinnedItem::create([
            'message_id' => $message->id,
            'group_id' => $group->id,
            'user_id' => $user->id,
        ]);

        $result = $this->repository->getPinnedMessages(['group_id' => $group->id]);

        $this->assertCount(1, $result);
        $this->assertEquals($group->id, $result->first()->group_id);
    }

    public function test_get_files_returns_messages_with_file_attachments(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user->id);

        $file = \App\Models\File::create(['uploader_id' => $user->id, 'name' => 'pic.png', 'ext' => 'png']);
        $message = Message::create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'With attachment',
        ]);
        \App\Models\MessagesFilesConnection::create([
            'message_id' => $message->id,
            'file_id' => $file->id,
        ]);

        $result = $this->repository->getFiles($group->id);

        $this->assertCount(1, $result);
        $this->assertEquals($message->id, $result->first()->id);
    }

    public function test_get_mutual_groups_returns_groups_with_both_users(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $this->actingAs($user1);
        $group = $this->makeGroup($user1->id, ['type' => 2]);
        $this->joinGroup($group->id, $user1->id);
        $this->joinGroup($group->id, $user2->id);

        $result = $this->repository->getMutualGroups($user1->id, $user2->id);

        $this->assertCount(1, $result);
    }

    public function test_get_only_group_ids_and_names_returns_minimal_data(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user->id, ['name' => 'Minimal Group']);

        $result = $this->repository->getOnlyGroupIdsAndNames();

        $this->assertCount(1, $result);
        $this->assertEquals('Minimal Group', $result->first()->name);
        $this->assertArrayNotHasKey('creator_id', $result->first()->toArray());
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $params = ['itemsPerPage' => 10, 'additional' => ['userId' => $user->id]];
        $result = $this->repository->getAllPaginate($params);

        $this->assertEquals(1, $result->total());
    }

    public function test_get_all_by_user_id_returns_groups_for_user(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);
        $group = $this->makeGroup($user->id);
        $this->joinGroup($group->id, $user->id);

        $params = ['itemsPerPage' => 10, 'additional' => ['userId' => $user->id]];
        $result = $this->repository->getAllByUserId($params);

        $this->assertCount(1, $result);
        $this->assertEquals($group->id, $result->first()->id);
    }

    public function test_get_or_create_group_creates_new_group_when_no_match(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $this->actingAs($user1);

        $result = $this->repository->getOrCreateGroup([
            'creator_id' => $user1->id,
            'name' => 'DM',
            'type' => 1,
        ], [$user1->id, $user2->id]);

        $this->assertNotNull($result);
        $this->assertDatabaseHas('groups', ['name' => 'DM']);
    }

    public function test_get_users_groups_returns_only_group_type_two(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);

        $privateChat = $this->makeGroup($user->id, ['type' => 1, 'name' => 'Private']);
        $groupChat = $this->makeGroup($user->id, ['type' => 2, 'name' => 'Group']);
        $this->joinGroup($privateChat->id, $user->id);
        $this->joinGroup($groupChat->id, $user->id);

        $params = ['additional' => ['userId' => $user->id]];
        $result = $this->repository->getUsersGroups($params);

        $this->assertCount(1, $result);
        $this->assertEquals('Group', $result->first()->name);
    }
}
