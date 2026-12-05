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

    // ── /api methods ─────────────────────────────────────────────────────────

    private function theme(int $id, bool $system = false): Theme
    {
        return (new Theme())->forceFill(['id' => $id, 'name' => "Theme {$id}", 'data' => '{}', 'is_system' => $system]);
    }

    private function themeData(): array
    {
        return [
            'body' => ['animationClass' => 'theme-flow', 'gradient' => ['colors' => ['#111111', '#222222'], 'angle' => 45]],
            'accent-color' => '#45cc2d',
            'bg-main-window' => '#2c2d32',
            'bg-main-message-container' => '#2c2d32',
            'opacity-window' => 0.7,
            'group-name-color' => '#b5e61d',
            'group-title-color' => '#b5e61d',
            'my-message-color' => '#55af56',
            'other-message-color' => '#f0f0f0',
            'title-brackets-color' => '#499144',
        ];
    }

    public function test_get_available_for_user_merges_system_and_own_themes_without_duplicates(): void
    {
        $this->repository->shouldReceive('getSystemThemes')->andReturn(new Collection([$this->theme(1, true)]));
        $this->repository->shouldReceive('getUserThemes')->with(5)->andReturn(new Collection([$this->theme(1, true), $this->theme(7)]));

        $this->assertSame([1, 7], $this->service->getAvailableForUser(5)->pluck('id')->all());
    }

    public function test_get_active_for_user_returns_connected_active_theme(): void
    {
        $theme = $this->theme(7);
        $this->repository->shouldReceive('getActiveThemeId')->with(5)->andReturn(7);
        $this->repository->shouldReceive('getById')->with(7)->andReturn($theme);

        $this->assertSame($theme, $this->service->getActiveForUser(5));
    }

    public function test_get_active_for_user_falls_back_to_first_system_theme(): void
    {
        $default = $this->theme(1, true);
        $this->repository->shouldReceive('getActiveThemeId')->andReturn(null);
        $this->repository->shouldReceive('getSystemThemes')->andReturn(new Collection([$default, $this->theme(2, true)]));

        $this->assertSame($default, $this->service->getActiveForUser(5));
    }

    public function test_activate_for_user_allows_system_theme_without_connection(): void
    {
        $this->repository->shouldReceive('getById')->with(1)->andReturn($this->theme(1, true));
        $this->repository->shouldReceive('activateForUser')->once()->with(5, 1)->andReturn(true);

        $this->assertTrue($this->service->activateForUser(5, 1));
    }

    public function test_activate_for_user_refuses_another_users_theme(): void
    {
        $this->repository->shouldReceive('getById')->with(9)->andReturn($this->theme(9));
        $this->repository->shouldReceive('isConnected')->with(5, 9)->andReturn(false);
        $this->repository->shouldNotReceive('activateForUser');

        $this->assertFalse($this->service->activateForUser(5, 9));
    }

    public function test_activate_for_user_refuses_unknown_theme(): void
    {
        $this->repository->shouldReceive('getById')->andReturn(null);
        $this->repository->shouldNotReceive('activateForUser');

        $this->assertFalse($this->service->activateForUser(5, 404));
    }

    public function test_is_editable_by_user_only_for_own_non_system_theme(): void
    {
        $this->repository->shouldReceive('getById')->with(1)->andReturn($this->theme(1, true));
        $this->repository->shouldReceive('getById')->with(7)->andReturn($this->theme(7));
        $this->repository->shouldReceive('getById')->with(9)->andReturn($this->theme(9));
        $this->repository->shouldReceive('isConnected')->with(5, 1)->andReturn(true);
        $this->repository->shouldReceive('isConnected')->with(5, 7)->andReturn(true);
        $this->repository->shouldReceive('isConnected')->with(5, 9)->andReturn(false);

        $this->assertFalse($this->service->isEditableByUser(5, 1));
        $this->assertTrue($this->service->isEditableByUser(5, 7));
        $this->assertFalse($this->service->isEditableByUser(5, 9));
    }

    public function test_create_for_user_stores_legacy_compatible_json(): void
    {
        $created = $this->theme(10);
        $this->repository->shouldReceive('create')
            ->once()
            ->with(Mockery::on(function (array $data) {
                $json = json_decode($data['data'], true);

                return $data['name'] === 'Neon'
                    && $data['user_id'] === 5
                    && $json['is-system'] === false
                    && $json['data']['bg-main-gradient'] === '#111111, #222222'
                    && $json['data']['bg-main'] === '#111111'
                    && $json['data']['bg-main-gradient-angle'] === 45
                    && $json['data']['body']['animationClass'] === 'theme-flow';
            }))
            ->andReturn($created);

        $this->assertSame($created, $this->service->createForUser(5, 'Neon', $this->themeData()));
    }

    public function test_update_for_user_refuses_system_theme(): void
    {
        $this->repository->shouldReceive('getById')->with(1)->andReturn($this->theme(1, true));
        $this->repository->shouldNotReceive('updateContent');

        $this->assertFalse($this->service->updateForUser(5, 1, 'Hacked', $this->themeData()));
    }

    public function test_update_for_user_updates_and_activates_own_theme(): void
    {
        $this->repository->shouldReceive('getById')->with(7)->andReturn($this->theme(7));
        $this->repository->shouldReceive('isConnected')->with(5, 7)->andReturn(true);
        $this->repository->shouldReceive('updateContent')->once()->with(7, 'Neon', Mockery::type('string'))->andReturn(true);
        $this->repository->shouldReceive('activateForUser')->once()->with(5, 7)->andReturn(true);

        $this->assertTrue($this->service->updateForUser(5, 7, 'Neon', $this->themeData()));
    }

    public function test_delete_for_user_falls_back_to_system_theme_when_active_theme_deleted(): void
    {
        $this->repository->shouldReceive('getById')->with(7)->andReturn($this->theme(7));
        $this->repository->shouldReceive('isConnected')->with(5, 7)->andReturn(true);
        $this->repository->shouldReceive('getActiveThemeId')->with(5)->andReturn(7);
        $this->repository->shouldReceive('deleteWithConnections')->once()->with(7)->andReturn(true);
        $this->repository->shouldReceive('getSystemThemes')->andReturn(new Collection([$this->theme(1, true)]));
        $this->repository->shouldReceive('activateForUser')->once()->with(5, 1)->andReturn(true);

        $this->assertTrue($this->service->deleteForUser(5, 7));
    }

    public function test_delete_for_user_keeps_active_theme_when_inactive_theme_deleted(): void
    {
        $this->repository->shouldReceive('getById')->with(7)->andReturn($this->theme(7));
        $this->repository->shouldReceive('isConnected')->andReturn(true);
        $this->repository->shouldReceive('getActiveThemeId')->andReturn(1);
        $this->repository->shouldReceive('deleteWithConnections')->andReturn(true);
        $this->repository->shouldReceive('getSystemThemes')->andReturn(new Collection([$this->theme(1, true)]));
        $this->repository->shouldNotReceive('activateForUser');

        $this->assertTrue($this->service->deleteForUser(5, 7));
    }

    public function test_delete_for_user_refuses_another_users_theme(): void
    {
        $this->repository->shouldReceive('getById')->with(9)->andReturn($this->theme(9));
        $this->repository->shouldReceive('isConnected')->with(5, 9)->andReturn(false);
        $this->repository->shouldNotReceive('deleteWithConnections');

        $this->assertFalse($this->service->deleteForUser(5, 9));
    }
}
