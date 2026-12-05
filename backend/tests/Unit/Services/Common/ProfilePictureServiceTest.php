<?php

namespace Tests\Unit\Services\Common;

use App\Models\ProfilePicture;
use App\Repositories\Interfaces\Common\IProfilePictureRepository;
use App\Services\Common\ProfilePictureService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class ProfilePictureServiceTest extends TestCase
{
    private IProfilePictureRepository $repository;
    private ProfilePictureService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(IProfilePictureRepository::class);
        $this->service = new ProfilePictureService($this->repository);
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
        $model = new ProfilePicture();
        $this->repository->shouldReceive('getById')->with(2)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(2));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new ProfilePicture();
        $this->repository->shouldReceive('create')->with(['file_id' => 1])->andReturn($model);

        $this->assertSame($model, $this->service->create(['file_id' => 1]));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['file_id' => 1]));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(['file_id' => 3])->andReturn(true);

        $this->assertTrue($this->service->update(['file_id' => 3]));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(['file_id' => 3]));
    }

    public function test_refresh_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('refresh')->with(['file_id' => 4])->andReturn(true);

        $this->assertTrue($this->service->refresh(['file_id' => 4]));
    }

    public function test_refresh_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('refresh')->andReturn(false);

        $this->assertFalse($this->service->refresh(['file_id' => 4]));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(9)->andReturn(true);

        $this->assertTrue($this->service->delete(9));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(9));
    }
}
