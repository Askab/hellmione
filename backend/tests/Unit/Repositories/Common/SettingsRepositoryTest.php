<?php

namespace Tests\Unit\Repositories\Common;

use App\Models\Settings;
use App\Models\User;
use App\Repositories\Common\SettingsRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SettingsRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private SettingsRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new SettingsRepository();
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_create_persists_settings_and_two_default_theme_connections(): void
    {
        $user = User::factory()->create();

        $result = $this->repository->create(['user_id' => $user->id, 'settings' => '{}']);

        $this->assertInstanceOf(Settings::class, $result);
        $this->assertDatabaseHas('settings', ['user_id' => $user->id]);
        $this->assertDatabaseHas('users_themes_connections', [
            'user_id' => $user->id,
            'theme_id' => 1,
            'is_active' => 1,
        ]);
        $this->assertDatabaseHas('users_themes_connections', [
            'user_id' => $user->id,
            'theme_id' => 2,
            'is_active' => 0,
        ]);
    }

    public function test_get_by_id_returns_record(): void
    {
        $user = User::factory()->create();
        $settings = Settings::create(['user_id' => $user->id, 'settings' => '{}']);

        $result = $this->repository->getById($settings->id);

        $this->assertInstanceOf(Settings::class, $result);
        $this->assertEquals($settings->id, $result->id);
    }

    public function test_get_by_user_id_returns_settings(): void
    {
        $user = User::factory()->create();
        Settings::create(['user_id' => $user->id, 'settings' => '{}']);

        $result = $this->repository->getByUserId($user->id);

        $this->assertNotNull($result);
        $this->assertEquals($user->id, $result->user_id);
    }

    public function test_get_by_user_id_returns_null_when_not_found(): void
    {
        $result = $this->repository->getByUserId(999);

        $this->assertNull($result);
    }

    public function test_get_all_returns_all_records(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();
        Settings::create(['user_id' => $user1->id, 'settings' => '{}']);
        Settings::create(['user_id' => $user2->id, 'settings' => '{}']);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_update_modifies_existing_record(): void
    {
        $user = User::factory()->create();
        $settings = Settings::create(['user_id' => $user->id, 'settings' => '{}']);

        $result = $this->repository->update($settings->id, ['settings' => '{"theme":"dark"}']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('settings', ['id' => $settings->id, 'settings' => '{"theme":"dark"}']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['settings' => '{}']);
    }

    public function test_delete_removes_record(): void
    {
        $user = User::factory()->create();
        $settings = Settings::create(['user_id' => $user->id, 'settings' => '{}']);

        $result = $this->repository->delete($settings->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('settings', ['id' => $settings->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }
}
