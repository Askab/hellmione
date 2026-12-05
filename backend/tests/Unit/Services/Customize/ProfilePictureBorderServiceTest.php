<?php

namespace Tests\Unit\Services\Customize;

use App\Models\ProfilePictureBorder;
use App\Repositories\Interfaces\Customize\IProfilePictureBorderRepository;
use App\Services\Customize\ProfilePictureBorderService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class ProfilePictureBorderServiceTest extends TestCase
{
    private IProfilePictureBorderRepository $repository;
    private ProfilePictureBorderService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(IProfilePictureBorderRepository::class);
        $this->service = new ProfilePictureBorderService($this->repository);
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
        $model = new ProfilePictureBorder();
        $this->repository->shouldReceive('getById')->with(3)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(3));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new ProfilePictureBorder();
        $data = ['name' => 'gold', 'color' => '#FFD700'];
        $this->repository->shouldReceive('create')->with($data)->andReturn($model);

        $this->assertSame($model, $this->service->create($data));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['name' => 'silver']));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['color' => '#C0C0C0'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['color' => '#C0C0C0']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['color' => '#C0C0C0']));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(4)->andReturn(true);

        $this->assertTrue($this->service->delete(4));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(4));
    }
}
