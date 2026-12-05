<?php

namespace Tests\Unit\Services\Message;

use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Models\User;
use App\Repositories\Interfaces\Message\IMessageRepository;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use App\Services\Message\MessageService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Event;
use Mockery;
use Tests\TestCase;

class MessageServiceTest extends TestCase
{
    private IMessageRepository $repository;
    private IGroupService $groupService;
    private IUserService $userService;
    private IFileService $fileService;
    private MessageService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository   = Mockery::mock(IMessageRepository::class);
        $this->groupService = Mockery::mock(IGroupService::class);
        $this->userService  = Mockery::mock(IUserService::class);
        $this->fileService  = Mockery::mock(IFileService::class);
        $this->service = new MessageService(
            $this->repository,
            $this->groupService,
            $this->userService,
            $this->fileService,
            new \App\Services\Common\HtmlSanitizerService
        );
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function makeUser(int $id): User
    {
        $user = new User();
        $user->id = $id;
        $user->name = "User {$id}";
        return $user;
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAll')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAll());
    }

    public function test_get_all_paginate_delegates_to_repository(): void
    {
        $paginator = Mockery::mock(LengthAwarePaginator::class);
        $this->repository->shouldReceive('getAllPaginate')->with(['page' => 1], [])->once()->andReturn($paginator);

        $this->assertSame($paginator, $this->service->getAllPaginate(['page' => 1]));
    }

    public function test_get_by_id_delegates_to_repository(): void
    {
        $message = new Message();
        $this->repository->shouldReceive('getById')->with(1)->once()->andReturn($message);

        $this->assertSame($message, $this->service->getById(1));
    }

    public function test_get_messages_by_scrolling_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getMessagesByScrolling')->with(1, 100)->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getMessagesByScrolling(1, 100));
    }

    public function test_get_message_reactions_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('getMessageReactions')->with(5)->once()->andReturn([]);

        $this->assertEquals([], $this->service->getMessageReactions(5));
    }

    public function test_search_passes_user_id_to_repository(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(10));
        $collection = new Collection();
        $this->repository->shouldReceive('search')->with(1, 10, 'hello')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->search(1, 'hello'));
    }

    public function test_toggle_pin_injects_current_user_id(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(7));
        $pinned = new MessagePinnedItem();
        $this->repository->shouldReceive('togglePin')
            ->with(Mockery::on(fn ($d) => $d['user_id'] === 7))
            ->once()
            ->andReturn($pinned);

        $this->assertSame($pinned, $this->service->togglePin(['message_id' => 1, 'group_id' => 2]));
    }

    public function test_create_sets_type_and_delegates_to_repository(): void
    {
        $message = new Message();
        $this->repository->shouldReceive('create')
            ->with(Mockery::on(fn ($d) => $d['type'] === 2))
            ->once()
            ->andReturn($message);

        $this->assertSame($message, $this->service->create(['group_id' => 1, 'message' => 'hi'], 2));
    }

    public function test_create_defaults_type_to_one(): void
    {
        $message = new Message();
        $this->repository->shouldReceive('create')
            ->with(Mockery::on(fn ($d) => $d['type'] === 1))
            ->once()
            ->andReturn($message);

        $result = $this->service->create(['group_id' => 1, 'message' => 'hi']);

        $this->assertSame($message, $result);
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['group_id' => 1]));
    }

    public function test_update_returns_false_when_user_is_not_message_owner(): void
    {
        $message = new Message();
        $message->user_id = 99;
        $message->type = 1;

        $this->repository->shouldReceive('getById')->with(1)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));

        $this->assertFalse($this->service->update(1, ['group_id' => 1, 'message' => 'edited']));
    }

    public function test_update_returns_false_when_message_type_is_not_one(): void
    {
        $message = new Message();
        $message->user_id = 5;
        $message->type = 2;

        $this->repository->shouldReceive('getById')->with(1)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));

        $this->assertFalse($this->service->update(1, ['group_id' => 1, 'message' => 'edited']));
    }

    public function test_update_fires_websocket_events_and_returns_true_on_success(): void
    {
        Event::fake();

        $message = new Message();
        $message->user_id = 5;
        $message->type = 1;

        $updatedMessage = new Message();

        $memberIds = collect([1, 2]);

        $this->repository->shouldReceive('getById')->with(1)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));
        $this->repository->shouldReceive('update')->with(1, Mockery::any())->andReturn(true);
        $this->repository->shouldReceive('getById')->andReturn($updatedMessage);
        $this->groupService->shouldReceive('getGroupMemberIds')->andReturn($memberIds);

        $result = $this->service->update(1, ['group_id' => 1, 'message' => 'edited']);

        $this->assertTrue($result);
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 2);
    }

    public function test_delete_returns_false_when_user_is_not_message_owner(): void
    {
        $message = new Message();
        $message->user_id = 99;
        $message->type = 1;

        $this->repository->shouldReceive('getById')->with(1)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));

        $this->assertFalse($this->service->delete(1));
    }

    public function test_delete_returns_false_when_message_type_is_not_one(): void
    {
        $message = new Message();
        $message->user_id = 5;
        $message->type = 3;

        $this->repository->shouldReceive('getById')->with(1)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));

        $this->assertFalse($this->service->delete(1));
    }

    public function test_delete_fires_websocket_events_and_returns_true_on_success(): void
    {
        Event::fake();

        $message = new Message();
        $message->user_id = 5;
        $message->type = 1;
        $message->group_id = 10;

        $memberIds = collect([1, 2, 3]);

        $this->repository->shouldReceive('getById')->with(1)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));
        $this->repository->shouldReceive('delete')->with(1)->andReturn(true);
        $this->groupService->shouldReceive('getGroupMemberIds')->with(10)->andReturn($memberIds);

        $this->assertTrue($this->service->delete(1));
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 3);
    }

    public function test_handle_seen_at_returns_true_when_no_unseen_messages(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));
        $this->repository->shouldReceive('hasAnyUnseenMessages')->with(1, 5)->andReturn(false);

        $this->assertTrue($this->service->handleSeenAt(1));
    }

    public function test_handle_seen_at_refreshes_last_read_and_fires_events_to_other_members(): void
    {
        Event::fake();

        $user = $this->makeUser(5);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($user);
        $this->repository->shouldReceive('hasAnyUnseenMessages')->with(1, 5)->andReturn(true);
        $this->groupService->shouldReceive('refreshLastReadAt')->with(1, 5)->once();
        $this->groupService->shouldReceive('getGroupMemberIds')->with(1)->andReturn(collect([5, 6, 7]));

        $result = $this->service->handleSeenAt(1);

        $this->assertTrue($result);
        // Events fired only for OTHER members (excluding current user 5)
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 2);
    }

    public function test_handle_typing_fires_events_to_all_group_members(): void
    {
        Event::fake();

        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));
        $this->groupService->shouldReceive('getGroupMemberIds')->with(2)->andReturn(collect([1, 2, 3]));

        $this->assertTrue($this->service->handleTyping(2));
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 3);
    }

    private function makeMessageWithAuthor(int $authorId, int $groupId = 1): Message
    {
        $author = new User();
        $author->id = $authorId;

        $message = new Message();
        $message->group_id = $groupId;
        $message->setRelation('author', $author);

        return $message;
    }

    public function test_delete_attachment_returns_false_when_user_is_not_author(): void
    {
        $message = $this->makeMessageWithAuthor(authorId: 99);

        $this->repository->shouldReceive('getById')->with(10)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));

        $this->assertFalse($this->service->deleteAttachment(['id' => 10, 'file_id' => 3]));
    }

    public function test_delete_attachment_returns_false_when_repository_delete_fails(): void
    {
        $message = $this->makeMessageWithAuthor(authorId: 5);

        $this->repository->shouldReceive('getById')->with(10)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));
        $this->repository->shouldReceive('deleteAttachment')->with(['id' => 10, 'file_id' => 3])->andReturn(false);

        $this->assertFalse($this->service->deleteAttachment(['id' => 10, 'file_id' => 3]));
    }

    public function test_delete_attachment_fires_events_and_returns_true_on_success(): void
    {
        Event::fake();

        $message = $this->makeMessageWithAuthor(authorId: 5);
        $memberIds = collect([1, 2]);

        $this->repository->shouldReceive('getById')->with(10)->andReturn($message);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(5));
        $this->repository->shouldReceive('deleteAttachment')->with(['id' => 10, 'file_id' => 3])->andReturn(true);
        $this->fileService->shouldReceive('delete')->with(3)->andReturn(true);
        $this->groupService->shouldReceive('getGroupMemberIds')->with(1)->andReturn($memberIds);

        $this->assertTrue($this->service->deleteAttachment(['id' => 10, 'file_id' => 3]));
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 2);
    }
}
