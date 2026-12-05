<?php

namespace Tests\Unit\Repositories\Message;

use App\Models\File;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Repositories\Message\MessageRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessageRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private MessageRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new MessageRepository();
    }

    private function makeUser(): \App\Models\User
    {
        return \App\Models\User::factory()->create();
    }

    private function makeGroup(\App\Models\User $creator): Group
    {
        return Group::create([
            'creator_id' => $creator->id,
            'name' => 'Test Group',
            'type' => 1,
        ]);
    }

    private function makeMessage(array $overrides = []): Message
    {
        return Message::create(array_merge([
            'user_id' => 1,
            'group_id' => 1,
            'type' => 1,
            'message' => 'Hello world',
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeMessage(['group_id' => 1]);
        $this->makeMessage(['group_id' => 2]);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_get_by_id_returns_record(): void
    {
        $message = $this->makeMessage();

        $result = $this->repository->getById($message->id);

        $this->assertInstanceOf(Message::class, $result);
        $this->assertEquals($message->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeMessage();
        $this->makeMessage();

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_create_persists_message_and_returns_entity_with_loaded_relations(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user);
        $this->actingAs($user);

        GroupsUsersConnection::create([
            'group_id' => $group->id,
            'user_id' => $user->id,
            'joined_at' => now(),
        ]);

        $result = $this->repository->create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'Hi there',
        ]);

        $this->assertInstanceOf(Message::class, $result);
        $this->assertDatabaseHas('messages', ['message' => 'Hi there']);
    }

    public function test_create_stores_mentions(): void
    {
        $user = $this->makeUser();
        $mentioned = $this->makeUser();
        $group = $this->makeGroup($user);
        $this->actingAs($user);

        GroupsUsersConnection::create(['group_id' => $group->id, 'user_id' => $user->id, 'joined_at' => now()]);

        $this->repository->create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'Hey @friend',
            'mentions' => [$mentioned->id],
        ]);

        $this->assertDatabaseHas('message_mentions', ['mentioned_user_id' => $mentioned->id]);
    }

    public function test_create_stores_file_attachments(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user);
        $file = File::create(['uploader_id' => $user->id, 'name' => 'img.png', 'ext' => 'png']);
        $this->actingAs($user);

        GroupsUsersConnection::create(['group_id' => $group->id, 'user_id' => $user->id, 'joined_at' => now()]);

        $this->repository->create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'See attachment',
            'files' => [$file->id],
        ]);

        $this->assertDatabaseHas('messages_files_connections', ['file_id' => $file->id]);
    }

    public function test_update_modifies_existing_message(): void
    {
        $message = $this->makeMessage(['message' => 'Original']);

        $result = $this->repository->update($message->id, ['message' => 'Edited']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('messages', ['id' => $message->id, 'message' => 'Edited']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['message' => 'X']);
    }

    public function test_delete_removes_message(): void
    {
        $message = $this->makeMessage();

        $result = $this->repository->delete($message->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('messages', ['id' => $message->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }

    public function test_delete_attachment_removes_message_file_connection(): void
    {
        $message = $this->makeMessage();
        $file = File::create(['uploader_id' => 1, 'name' => 'doc.pdf', 'ext' => 'pdf']);

        MessagesFilesConnection::create([
            'message_id' => $message->id,
            'file_id' => $file->id,
        ]);

        $result = $this->repository->deleteAttachment(['id' => $message->id, 'file_id' => $file->id]);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('messages_files_connections', [
            'message_id' => $message->id,
            'file_id' => $file->id,
        ]);
    }

    public function test_delete_attachment_returns_false_when_connection_not_found(): void
    {
        $result = $this->repository->deleteAttachment(['id' => 999, 'file_id' => 999]);

        $this->assertFalse($result);
    }

    public function test_has_any_unseen_messages_returns_true_when_unseen_exist(): void
    {
        $user = $this->makeUser();
        $sender = $this->makeUser();
        $group = $this->makeGroup($user);

        GroupsUsersConnection::create([
            'group_id' => $group->id,
            'user_id' => $user->id,
            'joined_at' => now(),
            'last_read_at' => null,
        ]);

        Message::create([
            'user_id' => $sender->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'Unread message',
        ]);

        $result = $this->repository->hasAnyUnseenMessages($group->id, $user->id);

        $this->assertTrue($result);
    }

    public function test_has_any_unseen_messages_returns_false_when_own_messages_only(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user);

        GroupsUsersConnection::create([
            'group_id' => $group->id,
            'user_id' => $user->id,
            'joined_at' => now(),
            'last_read_at' => null,
        ]);

        Message::create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'My own message',
        ]);

        $result = $this->repository->hasAnyUnseenMessages($group->id, $user->id);

        $this->assertFalse($result);
    }

    public function test_toggle_pin_creates_pin_when_not_exists(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user);
        $message = Message::create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'Important',
        ]);

        $data = [
            'message_id' => $message->id,
            'user_id' => $user->id,
            'group_id' => $group->id,
        ];

        $result = $this->repository->togglePin($data);

        $this->assertDatabaseHas('message_pinned_items', $data);
        $this->assertEquals($message->id, $result->message_id);
    }

    public function test_toggle_pin_removes_pin_when_already_exists(): void
    {
        $user = $this->makeUser();
        $group = $this->makeGroup($user);
        $message = Message::create([
            'user_id' => $user->id,
            'group_id' => $group->id,
            'type' => 1,
            'message' => 'Pinned',
        ]);

        $data = [
            'message_id' => $message->id,
            'user_id' => $user->id,
            'group_id' => $group->id,
        ];

        // First toggle: creates pin
        $this->repository->togglePin($data);

        // Second toggle: removes pin, returns empty MessagePinnedItem
        $result = $this->repository->togglePin($data);

        $this->assertDatabaseMissing('message_pinned_items', $data);
        $this->assertFalse($result->exists);
    }
}
