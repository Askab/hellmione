<?php

namespace Tests\Unit\Services\Customize;

use App\Models\Theme;
use App\Models\User;
use App\Repositories\Interfaces\Customize\IThemeRepository;
use App\Services\Customize\ThemeService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class ThemeServiceTest extends TestCase
{
    private IThemeRepository $repository;
    private IUserService $userService;
    private ThemeService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository  = Mockery::mock(IThemeRepository::class);
        $this->userService = Mockery::mock(IUserService::class);
        $this->service = new ThemeService($this->repository, $this->userService);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function currentUser(int $id = 1): User
    {
        $user = new User();
        $user->id = $id;
        return $user;
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAll')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAll());
    }

    public function test_get_by_user_id_passes_current_user_id_to_repository(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(5));
        $collection = new Collection();
        $this->repository->shouldReceive('getByUserId')
            ->with(['additional' => ['userId' => 5]])
            ->once()
            ->andReturn($collection);

        $this->assertSame($collection, $this->service->getByUserId());
    }

    public function test_get_users_active_theme_passes_current_user_id_to_repository(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(5));
        $theme = new Theme();
        $this->repository->shouldReceive('getUsersActiveTheme')
            ->with(['additional' => ['userId' => 5]])
            ->once()
            ->andReturn($theme);

        $this->assertSame($theme, $this->service->getUsersActiveTheme());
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
        $theme = new Theme();
        $this->repository->shouldReceive('getById')->with(2)->once()->andReturn($theme);

        $this->assertSame($theme, $this->service->getById(2));
    }

    public function test_create_injects_user_id_and_sets_is_system_false(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(3));

        $themeData = ['color' => 'blue', 'is-system' => true];
        $inputData = [
            'data' => json_encode($themeData),
            'name' => 'My Theme',
        ];

        $expectedData = $inputData;
        $expectedData['user_id'] = 3;
        $themeData['is-system'] = false;
        $expectedData['data'] = json_encode($themeData);

        $theme = new Theme();
        $this->repository->shouldReceive('create')
            ->with(Mockery::on(function ($arg) {
                $decoded = json_decode($arg['data'], true);
                return $arg['user_id'] === 3 && $decoded['is-system'] === false;
            }))
            ->once()
            ->andReturn($theme);

        $this->assertSame($theme, $this->service->create($inputData));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(3));
        $this->repository->shouldReceive('create')->andReturn(null);

        $result = $this->service->create(['data' => json_encode(['color' => 'red']), 'name' => 'X']);

        $this->assertNull($result);
    }

    public function test_update_injects_user_id_and_sets_is_system_false(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(3));

        $this->repository->shouldReceive('update')
            ->with(1, Mockery::on(function ($arg) {
                $decoded = json_decode($arg['data'], true);
                return $arg['user_id'] === 3 && $decoded['is-system'] === false;
            }))
            ->once()
            ->andReturn(true);

        $result = $this->service->update(1, [
            'data' => json_encode(['color' => 'green', 'is-system' => true]),
            'name' => 'Updated',
        ]);

        $this->assertTrue($result);
    }

    public function test_update_returns_false_on_repository_failure(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(3));
        $this->repository->shouldReceive('update')->andReturn(false);

        $result = $this->service->update(1, [
            'data' => json_encode(['color' => 'green']),
            'name' => 'Fail',
        ]);

        $this->assertFalse($result);
    }

    public function test_set_active_passes_user_id_to_repository(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(8));
        $this->repository->shouldReceive('setActive')
            ->with(10, ['user_id' => 8])
            ->once()
            ->andReturn(true);

        $this->assertTrue($this->service->setActive(10));
    }

    public function test_delete_passes_user_id_to_repository(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(8));
        $this->repository->shouldReceive('deleteByUserId')->with(5, 8)->once()->andReturn(true);

        $this->assertTrue($this->service->delete(5));
    }

    public function test_delete_returns_false_when_repository_fails(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(8));
        $this->repository->shouldReceive('deleteByUserId')->andReturn(false);

        $this->assertFalse($this->service->delete(5));
    }
}
