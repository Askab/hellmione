<?php

namespace Tests\Unit\Services\Emoji;

use App\Models\CustomEmoji;
use App\Repositories\Interfaces\Emoji\ICustomEmojiRepository;
use App\Services\Emoji\CustomEmojiService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class CustomEmojiServiceTest extends TestCase
{
    private ICustomEmojiRepository $repository;
    private CustomEmojiService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(ICustomEmojiRepository::class);
        $this->service = new CustomEmojiService($this->repository);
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
        $model = new CustomEmoji();
        $this->repository->shouldReceive('getById')->with(4)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(4));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new CustomEmoji();
        $data = ['name' => 'thumbsup', 'file_id' => 1];
        $this->repository->shouldReceive('create')->with($data)->andReturn($model);

        $this->assertSame($model, $this->service->create($data));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['name' => 'sad']));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['name' => 'wave'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['name' => 'wave']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['name' => 'wave']));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(2)->andReturn(true);

        $this->assertTrue($this->service->delete(2));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(2));
    }
}
