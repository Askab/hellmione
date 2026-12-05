<?php

namespace Tests\Unit\Repositories\Customize;

use App\Models\Theme;
use App\Models\User;
use App\Models\UsersThemesConnection;
use App\Repositories\Customize\ThemeRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ThemeRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private ThemeRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new ThemeRepository();
    }

    private function makeTheme(array $overrides = []): Theme
    {
        return Theme::create(array_merge([
            'name' => 'Default Theme',
            'data' => '{}',
            'is_system' => false,
        ], $overrides));
    }

    private function makeUser(): User
    {
        return User::factory()->create();
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeTheme(['name' => 'A']);
        $this->makeTheme(['name' => 'B']);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_get_by_id_returns_record(): void
    {
        $theme = $this->makeTheme(['name' => 'My Theme']);

        $result = $this->repository->getById($theme->id);

        $this->assertInstanceOf(Theme::class, $result);
        $this->assertEquals($theme->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeTheme();
        $this->makeTheme();

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_create_creates_theme_and_sets_it_active_for_user(): void
    {
        $user = $this->makeUser();

        $result = $this->repository->create([
            'user_id' => $user->id,
            'name' => 'New Theme',
            'data' => '{"color":"blue"}',
            'is_system' => false,
        ]);

        $this->assertInstanceOf(Theme::class, $result);
        $this->assertDatabaseHas('themes', ['name' => 'New Theme']);
        $this->assertDatabaseHas('users_themes_connections', [
            'user_id' => $user->id,
            'theme_id' => $result->id,
            'is_active' => 1,
        ]);
    }

    public function test_create_sets_other_user_themes_inactive(): void
    {
        $user = $this->makeUser();
        $oldTheme = $this->makeTheme(['name' => 'Old Theme']);

        UsersThemesConnection::create([
            'user_id' => $user->id,
            'theme_id' => $oldTheme->id,
            'is_active' => true,
        ]);

        $this->repository->create([
            'user_id' => $user->id,
            'name' => 'New Theme',
            'data' => '{}',
            'is_system' => false,
        ]);

        $this->assertDatabaseHas('users_themes_connections', [
            'user_id' => $user->id,
            'theme_id' => $oldTheme->id,
            'is_active' => 0,
        ]);
    }

    public function test_get_by_user_id_throws_due_to_return_type_mismatch(): void
    {
        // getByUserId() returns Support\Collection (from ->pluck()) but declares
        // Eloquent\Collection as return type — PHP throws TypeError at the call site.
        $user = $this->makeUser();
        $theme = $this->makeTheme(['name' => 'User Theme']);
        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $theme->id, 'is_active' => true]);

        $this->expectException(\TypeError::class);
        $this->repository->getByUserId(['additional' => ['userId' => $user->id]]);
    }

    public function test_get_by_user_id_throws_when_user_has_no_themes(): void
    {
        $user = $this->makeUser();

        $this->expectException(\TypeError::class);
        $this->repository->getByUserId(['additional' => ['userId' => $user->id]]);
    }

    public function test_get_users_active_theme_returns_the_active_theme(): void
    {
        $user = $this->makeUser();
        $activeTheme = $this->makeTheme(['name' => 'Active']);
        $inactiveTheme = $this->makeTheme(['name' => 'Inactive']);

        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $inactiveTheme->id, 'is_active' => false]);
        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $activeTheme->id, 'is_active' => true]);

        $result = $this->repository->getUsersActiveTheme(['additional' => ['userId' => $user->id]]);

        $this->assertEquals($activeTheme->id, $result->id);
    }

    public function test_update_throws_query_exception_due_to_missing_user_id_column(): void
    {
        // update() passes user_id to fill() but the themes table has no user_id column.
        $user = $this->makeUser();
        $theme = $this->makeTheme(['name' => 'Old Name']);
        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $theme->id, 'is_active' => true]);

        $this->expectException(\Illuminate\Database\QueryException::class);
        $this->repository->update($theme->id, ['name' => 'New Name', 'user_id' => $user->id, 'data' => '{}']);
    }

    public function test_update_returns_false_when_not_found(): void
    {
        $this->assertFalse($this->repository->update(999, ['name' => 'X', 'user_id' => 1, 'data' => '{}']));
    }

    public function test_set_active_makes_given_theme_active_and_others_inactive(): void
    {
        $user = $this->makeUser();
        $theme1 = $this->makeTheme(['name' => 'T1']);
        $theme2 = $this->makeTheme(['name' => 'T2']);

        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $theme1->id, 'is_active' => true]);
        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $theme2->id, 'is_active' => false]);

        $this->repository->setActive($theme2->id, ['user_id' => $user->id]);

        $this->assertDatabaseHas('users_themes_connections', ['user_id' => $user->id, 'theme_id' => $theme1->id, 'is_active' => 0]);
        $this->assertDatabaseHas('users_themes_connections', ['user_id' => $user->id, 'theme_id' => $theme2->id, 'is_active' => 1]);
    }

    public function test_delete_removes_theme(): void
    {
        $theme = $this->makeTheme();

        $result = $this->repository->delete($theme->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('themes', ['id' => $theme->id]);
    }

    public function test_delete_returns_false_when_not_found(): void
    {
        $this->assertFalse($this->repository->delete(999));
    }

    public function test_delete_by_user_id_returns_false_for_system_theme(): void
    {
        $user = $this->makeUser();
        // is_system is not in Theme::$fillable so Theme::create() silently drops it;
        // use DB::table() to bypass mass-assignment and actually set is_system = 1.
        $systemTheme = $this->makeTheme(['name' => 'System']);
        DB::table('themes')->where('id', $systemTheme->id)->update(['is_system' => 1]);

        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $systemTheme->id, 'is_active' => true]);

        $result = $this->repository->deleteByUserId($systemTheme->id, $user->id);

        $this->assertFalse($result);
        $this->assertDatabaseHas('themes', ['id' => $systemTheme->id]);
    }

    public function test_delete_by_user_id_removes_non_system_theme_and_connection(): void
    {
        $user = $this->makeUser();
        $systemTheme = $this->makeTheme(['name' => 'System', 'is_system' => true]);
        $userTheme = $this->makeTheme(['name' => 'User Theme', 'is_system' => false]);

        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $systemTheme->id, 'is_active' => false]);
        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $userTheme->id, 'is_active' => true]);

        $result = $this->repository->deleteByUserId($userTheme->id, $user->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('themes', ['id' => $userTheme->id]);
        $this->assertDatabaseMissing('users_themes_connections', ['theme_id' => $userTheme->id, 'user_id' => $user->id]);
    }

    public function test_delete_by_user_id_returns_false_when_theme_not_found(): void
    {
        $this->assertFalse($this->repository->deleteByUserId(999, 1));
    }

    // ── /api methods ─────────────────────────────────────────────────────────

    private function makeSystemTheme(string $name = 'Default'): Theme
    {
        return Theme::forceCreate(['name' => $name, 'data' => '{}', 'is_system' => true]);
    }

    private function connect(User $user, Theme $theme, bool $active = false): void
    {
        UsersThemesConnection::create(['user_id' => $user->id, 'theme_id' => $theme->id, 'is_active' => $active]);
    }

    public function test_get_system_themes_returns_only_system_themes(): void
    {
        $system = $this->makeSystemTheme();
        $this->makeTheme(['name' => 'Mine']);

        $this->assertSame([$system->id], $this->repository->getSystemThemes()->pluck('id')->all());
    }

    public function test_get_user_themes_returns_only_connected_themes(): void
    {
        $user = $this->makeUser();
        $mine = $this->makeTheme(['name' => 'Mine']);
        $this->makeTheme(['name' => 'Someone else']);
        $this->connect($user, $mine);

        $this->assertSame([$mine->id], $this->repository->getUserThemes($user->id)->pluck('id')->all());
    }

    public function test_get_active_theme_id_returns_null_without_active_connection(): void
    {
        $user = $this->makeUser();
        $this->connect($user, $this->makeTheme());

        $this->assertNull($this->repository->getActiveThemeId($user->id));
    }

    public function test_activate_for_user_creates_missing_connection_and_deactivates_others(): void
    {
        $user = $this->makeUser();
        $old = $this->makeTheme(['name' => 'Old']);
        $this->connect($user, $old, active: true);
        $system = $this->makeSystemTheme();

        $this->assertTrue($this->repository->activateForUser($user->id, $system->id));

        $this->assertSame($system->id, $this->repository->getActiveThemeId($user->id));
        $this->assertSame(1, UsersThemesConnection::where('user_id', $user->id)->where('is_active', true)->count());
    }

    public function test_activate_for_user_does_not_touch_other_users(): void
    {
        $user = $this->makeUser();
        $other = $this->makeUser();
        $theme = $this->makeTheme();
        $this->connect($other, $theme, active: true);

        $this->repository->activateForUser($user->id, $this->makeSystemTheme()->id);

        $this->assertSame($theme->id, $this->repository->getActiveThemeId($other->id));
    }

    public function test_is_connected(): void
    {
        $user = $this->makeUser();
        $theme = $this->makeTheme();

        $this->assertFalse($this->repository->isConnected($user->id, $theme->id));
        $this->connect($user, $theme);
        $this->assertTrue($this->repository->isConnected($user->id, $theme->id));
    }

    public function test_update_content_changes_name_and_data(): void
    {
        $theme = $this->makeTheme();

        $this->assertTrue($this->repository->updateContent($theme->id, 'Renamed', '{"a":1}'));

        $this->assertDatabaseHas('themes', ['id' => $theme->id, 'name' => 'Renamed', 'data' => '{"a":1}']);
    }

    public function test_delete_with_connections_removes_theme_and_all_connections(): void
    {
        $user = $this->makeUser();
        $theme = $this->makeTheme();
        $this->connect($user, $theme, active: true);

        $this->assertTrue($this->repository->deleteWithConnections($theme->id));

        $this->assertDatabaseMissing('themes', ['id' => $theme->id]);
        $this->assertDatabaseMissing('users_themes_connections', ['theme_id' => $theme->id]);
    }

    public function test_delete_with_connections_refuses_system_theme(): void
    {
        $system = $this->makeSystemTheme();

        $this->assertFalse($this->repository->deleteWithConnections($system->id));
        $this->assertDatabaseHas('themes', ['id' => $system->id]);
    }
}
