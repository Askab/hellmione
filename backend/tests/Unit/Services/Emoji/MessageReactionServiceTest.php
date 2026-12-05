<?php

namespace Tests\Unit\Services\Emoji;

use App\Models\MessageReaction;
use App\Models\User;
use App\Repositories\Interfaces\Emoji\IMessageReactionRepository;
use App\Services\Emoji\MessageReactionService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Event;
use Mockery;
use Tests\TestCase;

class MessageReactionServiceTest extends TestCase
{
    private IMessageReactionRepository $repository;
    private IUserService $userService;
    private IGroupService $groupService;
    private MessageReactionService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(IMessageReactionRepository::class);
        $this->userService = Mockery::mock(IUserService::class);
        $this->groupService = Mockery::mock(IGroupService::class);
        $this->service = new MessageReactionService(
            $this->repository,
            $this->userService,
            $this->groupService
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

    public function test_get_all_paginate_delegates_to_repository(): void
    {
        $paginator = Mockery::mock(LengthAwarePaginator::class);
        $this->repository->shouldReceive('getAllPaginate')
            ->with(['page' => 1], [])
            ->once()
            ->andReturn($paginator);

        $this->assertSame($paginator, $this->service->getAllPaginate(['page' => 1]));
    }

    public function test_get_by_id_delegates_to_repository(): void
    {
        $model = new MessageReaction();
        $this->repository->shouldReceive('getById')->with(5)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(5));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new MessageReaction();
        $data = ['message_id' => 1, 'emoji' => '👍'];
        $this->repository->shouldReceive('create')->with($data)->andReturn($model);

        $this->assertSame($model, $this->service->create($data));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['message_id' => 1]));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['emoji' => '❤️'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['emoji' => '❤️']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['emoji' => '❤️']));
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

    public function test_toggle_delegates_to_repository(): void
    {
        $model = new MessageReaction();
        $data = ['message_id' => 1, 'emoji' => '👍', 'user_id' => 10];
        $this->repository->shouldReceive('toggle')->with($data)->once()->andReturn($model);

        $this->assertSame($model, $this->service->toggle($data));
    }

    public function test_send_reaction_fires_event_for_each_group_member(): void
    {
        Event::fake();

        $user = new User();
        $user->id = 99;

        $memberIds = collect([1, 2, 3]);

        $this->userService->shouldReceive('getCurrentUser')->andReturn($user);
        $this->groupService->shouldReceive('getGroupMemberIds')->with(5)->andReturn($memberIds);

        $this->service->sendReaction([
            'group_id' => 5,
            'message_id' => 10,
            'emoji' => '🔥'
        ]);

        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 3);
    }
}
