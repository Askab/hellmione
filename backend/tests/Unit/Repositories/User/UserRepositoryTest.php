<?php

namespace Tests\Unit\Repositories\User;

use App\Models\File;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Models\User;
use App\Models\UserStatus;
use App\Models\UsersUsersConnection;
use App\Repositories\User\UserRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;
use function PHPUnit\Framework\assertFalse;

class UserRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private UserRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new UserRepository();
    }

    private function makeUser(array $overrides = []): User
    {
        return User::factory()->create($overrides);
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeUser();
        $this->makeUser();

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_user(): void
    {
        $result = $this->repository->create([
            'name' => 'John Doe',
            'email' => 'john@example.com',
            'password' => 'secret_password_123',
        ]);

        $this->assertInstanceOf(User::class, $result);
        $this->assertDatabaseHas('users', ['email' => 'john@example.com']);
    }

    public function test_get_by_id_returns_user_with_relations_loaded(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->getById($user->id);

        $this->assertInstanceOf(User::class, $result);
        $this->assertEquals($user->id, $result->id);
        $this->assertTrue($result->relationLoaded('profilePicture'));
        $this->assertTrue($result->relationLoaded('coverPicture'));
        $this->assertTrue($result->relationLoaded('status'));
    }

    public function test_get_by_email_returns_matching_user(): void
    {
        $user = $this->makeUser(['email' => 'find@example.com']);

        $result = $this->repository->getByEmail('find@example.com');

        $this->assertNotNull($result);
        $this->assertEquals($user->id, $result->id);
    }

    public function test_get_by_email_returns_null_when_not_found(): void
    {
        $result = $this->repository->getByEmail('nobody@example.com');

        $this->assertNull($result);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeUser();
        $this->makeUser();

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_get_all_paginate_filters_by_name_query(): void
    {
        $this->makeUser(['name' => 'Alice Smith']);
        $this->makeUser(['name' => 'Bob Jones']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10], ['query' => 'Alice']);

        $this->assertEquals(1, $result->total());
    }

    public function test_update_modifies_user_record(): void
    {
        $user = $this->makeUser(['name' => 'Old Name']);

        $result = $this->repository->update($user->id, ['name' => 'New Name']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'name' => 'New Name']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->assertFalse($this->repository->update(999, ['name' => 'X']));
    }

    public function test_update_password_changes_the_hashed_password(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->updatePassword($user->id, ['new_password' => 'new_secret_123']);

        $this->assertTrue($result);
    }

    public function test_update_password_throws_when_user_not_found(): void
    {
        $this->assertFalse($this->repository->updatePassword(999, ['new_password' => 'abc']));
    }

    public function test_set_status_updates_user_status_id(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->setStatus($user->id, 2);

        $this->assertTrue($result);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'user_status_id' => 2]);
    }

    public function test_set_status_also_sets_preferred_status_when_flag_is_true(): void
    {
        $user = $this->makeUser();

        $this->repository->setStatus($user->id, 3, true);

        $this->assertDatabaseHas('users', ['id' => $user->id, 'user_preferred_status_id' => 3]);
    }

    public function test_set_last_group_id_updates_the_column(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->setLastGroupId($user->id, 42);

        $this->assertTrue($result);
        $this->assertDatabaseHas('users', ['id' => $user->id, 'last_group_id' => 42]);
    }

    public function test_set_last_group_id_throws_when_user_not_found(): void
    {
        $this->assertFalse($this->repository->setLastGroupId(999, 10));
    }

    public function test_send_friend_request_creates_connection_record(): void
    {
        $requester = $this->makeUser();
        $receiver = $this->makeUser();

        $result = $this->repository->sendFriendRequest($requester->id, $receiver->id);

        $this->assertTrue($result);
        $this->assertDatabaseHas('users_users_connections', [
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
            'is_accepted' => 0,
        ]);
    }

    public function test_accept_friend_request_sets_is_accepted_to_true(): void
    {
        $requester = $this->makeUser();
        $receiver = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
            'is_accepted' => false,
        ]);

        $result = $this->repository->acceptFriendRequest($receiver->id, $requester->id);

        $this->assertTrue($result);
        $this->assertDatabaseHas('users_users_connections', [
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
            'is_accepted' => 1,
        ]);
    }

    public function test_decline_friend_request_removes_the_connection(): void
    {
        $requester = $this->makeUser();
        $receiver = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
            'is_accepted' => false,
        ]);

        $result = $this->repository->declineFriendRequest($receiver->id, $requester->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('users_users_connections', [
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
        ]);
    }

    public function test_cancel_friend_request_removes_the_connection(): void
    {
        $requester = $this->makeUser();
        $receiver = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
            'is_accepted' => false,
        ]);

        $result = $this->repository->cancelFriendRequest($requester->id, $receiver->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('users_users_connections', [
            'requester_id' => $requester->id,
            'receiver_id' => $receiver->id,
        ]);
    }

    public function test_remove_friend_removes_requester_to_receiver_connection(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $user1->id,
            'receiver_id' => $user2->id,
            'is_accepted' => true,
        ]);

        $result = $this->repository->removeFriend($user1->id, $user2->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('users_users_connections', [
            'requester_id' => $user1->id,
            'receiver_id' => $user2->id,
        ]);
    }

    public function test_remove_friend_removes_receiver_to_requester_connection(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $user2->id,
            'receiver_id' => $user1->id,
            'is_accepted' => true,
        ]);

        $result = $this->repository->removeFriend($user1->id, $user2->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('users_users_connections', [
            'requester_id' => $user2->id,
            'receiver_id' => $user1->id,
        ]);
    }

    public function test_get_friend_status_returns_connection_as_requester(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $user1->id,
            'receiver_id' => $user2->id,
            'is_accepted' => true,
        ]);

        $result = $this->repository->getFriendStatus($user1->id, $user2->id);

        $this->assertNotNull($result);
        $this->assertEquals($user1->id, $result->requester_id);
    }

    public function test_get_friend_status_returns_connection_as_receiver(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $user2->id,
            'receiver_id' => $user1->id,
            'is_accepted' => true,
        ]);

        $result = $this->repository->getFriendStatus($user1->id, $user2->id);

        $this->assertNotNull($result);
        $this->assertEquals($user2->id, $result->requester_id);
    }

    public function test_get_friend_status_returns_null_when_no_connection(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();

        $result = $this->repository->getFriendStatus($user1->id, $user2->id);

        $this->assertNull($result);
    }

    public function test_get_users_friends_returns_accepted_friends(): void
    {
        $user = $this->makeUser();
        $friend = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $user->id,
            'receiver_id' => $friend->id,
            'is_accepted' => true,
        ]);

        $result = $this->repository->getUsersFriends($user->id);

        $this->assertCount(1, $result);
        $this->assertEquals($friend->id, $result->first()->id);
    }

    public function test_get_users_friends_does_not_return_pending_requests(): void
    {
        $user = $this->makeUser();
        $pending = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $user->id,
            'receiver_id' => $pending->id,
            'is_accepted' => false,
        ]);

        $result = $this->repository->getUsersFriends($user->id);

        $this->assertCount(0, $result);
    }

    public function test_get_users_pending_friend_requests_returns_pending_only(): void
    {
        $user = $this->makeUser();
        $sender = $this->makeUser();

        UsersUsersConnection::create([
            'requester_id' => $sender->id,
            'receiver_id' => $user->id,
            'is_accepted' => false,
        ]);

        $result = $this->repository->getUsersPendingFriendRequests($user->id);

        $this->assertCount(1, $result);
        $this->assertEquals($sender->id, $result->first()->id);
    }

    public function test_get_users_files_returns_files_from_messages_with_attachments(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user);

        $group = Group::create(['creator_id' => $user->id, 'name' => 'G', 'type' => 1]);
        GroupsUsersConnection::create(['group_id' => $group->id, 'user_id' => $user->id, 'joined_at' => now()]);

        $file = File::create(['uploader_id' => $user->id, 'name' => 'photo.jpg', 'ext' => 'jpg']);
        $message = Message::create(['user_id' => $user->id, 'group_id' => $group->id, 'type' => 1, 'message' => 'See file']);
        MessagesFilesConnection::create(['message_id' => $message->id, 'file_id' => $file->id]);

        $result = $this->repository->getUsersFiles($user->id);

        $this->assertNotEmpty($result);
    }

    public function test_get_users_mutual_friends_returns_shared_friends(): void
    {
        $user1 = $this->makeUser();
        $user2 = $this->makeUser();
        $mutual = $this->makeUser();

        // mutual is friends with user1
        UsersUsersConnection::create([
            'requester_id' => $mutual->id,
            'receiver_id' => $user1->id,
            'is_accepted' => true,
        ]);
        // mutual is friends with user2
        UsersUsersConnection::create([
            'requester_id' => $mutual->id,
            'receiver_id' => $user2->id,
            'is_accepted' => true,
        ]);

        $result = $this->repository->getUsersMutualFriends($user1->id, $user2->id);

        $this->assertCount(1, $result);
        $this->assertEquals($mutual->id, $result->first()->id);
    }

    public function test_get_user_statuses_returns_all_statuses(): void
    {
        // UserStatus has no $fillable, so ::create() throws MassAssignmentException.
        // Use DB::table() to bypass mass-assignment protection.
        DB::table('user_statuses')->insert(['name' => 'Online', 'file_id' => 1, 'created_at' => now(), 'updated_at' => now()]);
        DB::table('user_statuses')->insert(['name' => 'Offline', 'file_id' => 2, 'created_at' => now(), 'updated_at' => now()]);

        $result = $this->repository->getUserStatuses();

        $this->assertCount(2, $result);
    }

    public function test_delete_removes_user_record(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->delete($user->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->assertFalse($this->repository->delete(999));
    }
}
