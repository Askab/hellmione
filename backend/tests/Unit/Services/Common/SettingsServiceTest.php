<?php

namespace Tests\Unit\Services\Common;

use App\Models\Settings;
use App\Models\User;
use App\Repositories\Interfaces\Common\ISettingsRepository;
use App\Services\Common\SettingsService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class SettingsServiceTest extends TestCase
{
    private ISettingsRepository $repository;
    private IUserService $userService;
    private SettingsService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(ISettingsRepository::class);
        $this->userService = Mockery::mock(IUserService::class);
        $this->service = new SettingsService($this->repository, $this->userService);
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

    public function test_get_by_id_delegates_to_repository(): void
    {
        $settings = new Settings();
        $this->repository->shouldReceive('getById')->with(1)->once()->andReturn($settings);

        $this->assertSame($settings, $this->service->getById(1));
    }

    public function test_get_by_user_id_delegates_to_repository(): void
    {
        $settings = new Settings();
        $this->repository->shouldReceive('getByUserId')->with(5)->once()->andReturn($settings);

        $this->assertSame($settings, $this->service->getByUserId(5));
    }

    public function test_set_updates_existing_settings(): void
    {
        $user = new User();
        $user->id = 1;

        $settings = Mockery::mock(Settings::class)->makePartial();
        $settings->id = 10;
        $settings->shouldReceive('assocArray')->andReturn(['existing' => 'data']);

        $this->userService->shouldReceive('getCurrentUser')->andReturn($user);
        $this->repository->shouldReceive('getByUserId')->with(1)->andReturn($settings);
        $this->repository->shouldReceive('update')
            ->with(10, ['settings' => json_encode(['existing' => 'data', 'theme' => 'dark'])])
            ->andReturn(true);

        $this->assertTrue($this->service->set('theme', 'dark'));
    }

    public function test_set_creates_settings_record_when_none_exists(): void
    {
        $user = new User();
        $user->id = 1;

        $newSettings = Mockery::mock(Settings::class)->makePartial();
        $newSettings->id = 20;
        $newSettings->shouldReceive('assocArray')->andReturn([]);

        $this->userService->shouldReceive('getCurrentUser')->andReturn($user);
        $this->repository->shouldReceive('getByUserId')->with(1)->andReturn(null);
        $this->repository->shouldReceive('create')->with(['user_id' => 1])->andReturn($newSettings);
        $this->repository->shouldReceive('update')
            ->with(20, ['settings' => json_encode(['newKey' => 'newVal'])])
            ->andReturn(true);

        $this->assertTrue($this->service->set('newKey', 'newVal'));
    }

    public function test_create_returns_model_on_success(): void
    {
        $settings = new Settings();
        $this->repository->shouldReceive('create')->with(['user_id' => 5])->andReturn($settings);

        $this->assertSame($settings, $this->service->create(['user_id' => 5]));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['user_id' => 5]));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['settings' => '{}'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['settings' => '{}']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, []));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(1)->andReturn(true);

        $this->assertTrue($this->service->delete(1));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(1));
    }
}
