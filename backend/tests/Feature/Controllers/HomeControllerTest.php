<?php

namespace Tests\Feature\Controllers;

use App\Models\Group;
use App\Models\Theme;
use App\Models\User;
use App\Services\Interfaces\Common\ICacheService;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Customize\IThemeService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Tests\TestCase;

class HomeControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    public function test_index_returns_home_view(): void
    {
        $response = $this->get('/conversation');

        $response->assertStatus(200)->assertViewIs('home');
    }

    public function test_index_passes_group_id_to_view(): void
    {
        $response = $this->get('/conversation/5');

        $response->assertStatus(200)->assertViewHas('groupId', 5);
    }

    public function test_boot_returns_json_with_expected_keys(): void
    {
        $currentUser = User::factory()->make(['id' => 1, 'last_group_id' => 0]);
        // Prevent serialization from querying users_users_connections via $appends accessor
        $currentUser->setAppends([]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getCurrentUser')->andReturn($currentUser);
        $userServiceMock->shouldReceive('handleAuthStatus')->andReturn($currentUser);
        $userServiceMock->shouldReceive('updateSilent')->andReturn(true);
        // getUserStatuses returns Eloquent Collection
        $userServiceMock->shouldReceive('getUserStatuses')->andReturn(new EloquentCollection());

        $this->mock(IConfigService::class)
            ->shouldReceive('getRouteList')->andReturn([]);

        $groupServiceMock = $this->mock(IGroupService::class);
        $groupServiceMock->shouldReceive('getTheFreshestGroup')->andReturn(null);
        // getAllByUserId returns Eloquent Collection
        $groupServiceMock->shouldReceive('getAllByUserId')->andReturn(new EloquentCollection());

        $this->mock(IMessageService::class)
            ->shouldReceive('handleSeenAt')->andReturn(true);

        $cacheServiceMock = $this->mock(ICacheService::class);
        $cacheServiceMock->shouldReceive('getUsersInCall')->andReturn([]);
        $cacheServiceMock->shouldReceive('checkIfUserIsInCall')->andReturn(0);

        $themeServiceMock = $this->mock(IThemeService::class);
        // getUsersActiveTheme returns Theme (non-nullable)
        $themeServiceMock->shouldReceive('getUsersActiveTheme')->andReturn(new Theme());
        // getAll returns Eloquent Collection
        $themeServiceMock->shouldReceive('getAll')->andReturn(new EloquentCollection());

        $response = $this->post('/boot', []);

        $response->assertStatus(200)
            ->assertJsonStructure(['currentUser', 'groups', 'routes']);
    }

    public function test_boot_loads_requested_group_when_group_id_is_provided(): void
    {
        $currentUser = User::factory()->make(['id' => 1, 'last_group_id' => 0]);
        $currentUser->setAppends([]);
        $group = new Group();
        $group->id = 7;
        $group->setAppends([]);

        $userServiceMock = $this->mock(IUserService::class);
        $userServiceMock->shouldReceive('getCurrentUser')->andReturn($currentUser);
        $userServiceMock->shouldReceive('handleAuthStatus')->andReturn($currentUser);
        $userServiceMock->shouldReceive('updateSilent')->andReturn(true);
        $userServiceMock->shouldReceive('getUserStatuses')->andReturn(new EloquentCollection());

        $this->mock(IConfigService::class)
            ->shouldReceive('getRouteList')->andReturn([]);

        $groupServiceMock = $this->mock(IGroupService::class);
        $groupServiceMock->shouldReceive('getById')->with(7, \Mockery::any())->andReturn($group);
        $groupServiceMock->shouldReceive('getAllByUserId')->andReturn(new EloquentCollection());

        $this->mock(IMessageService::class)
            ->shouldReceive('handleSeenAt')->andReturn(true);

        $cacheServiceMock = $this->mock(ICacheService::class);
        $cacheServiceMock->shouldReceive('getUsersInCall')->andReturn([]);
        $cacheServiceMock->shouldReceive('checkIfUserIsInCall')->andReturn(0);

        $themeServiceMock = $this->mock(IThemeService::class);
        $themeServiceMock->shouldReceive('getUsersActiveTheme')->andReturn(new Theme());
        $themeServiceMock->shouldReceive('getAll')->andReturn(new EloquentCollection());

        $response = $this->post('/boot', ['group_id' => 7]);

        $response->assertStatus(200)->assertJsonPath('currentGroup.id', 7);
    }
}
