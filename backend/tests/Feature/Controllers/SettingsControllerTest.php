<?php

namespace Tests\Feature\Controllers;

use App\Models\User;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Customize\IProfilePictureBorderService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Tests\TestCase;

class SettingsControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    public function test_load_menu_returns_menu_array(): void
    {
        $this->mock(IConfigService::class)
            ->shouldReceive('getConfigValue')
            ->with('user.settings.menu')
            ->andReturn([
                ['label' => 'Profile', 'link' => ''],
                ['label' => 'Security', 'link' => ''],
            ]);

        $this->mock(IUserService::class);
        $this->mock(IProfilePictureBorderService::class);

        $response = $this->post('/settings/menu', []);

        $response->assertStatus(200)->assertJsonStructure(['menu']);
    }

    public function test_load_menu_generates_route_for_items_with_link(): void
    {
        $this->mock(IConfigService::class)
            ->shouldReceive('getConfigValue')
            ->with('user.settings.menu')
            ->andReturn([
                ['label' => 'Home', 'link' => 'home'],
            ]);

        $this->mock(IUserService::class);
        $this->mock(IProfilePictureBorderService::class);

        $response = $this->post('/settings/menu', []);

        $response->assertStatus(200);
        $menu = $response->json('menu');
        $this->assertStringContainsString('http', $menu[0]['link']);
    }

    public function test_load_profile_returns_user_and_borders(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        $currentUser->setAppends([]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        // getAll() returns Eloquent Collection
        $this->mock(IProfilePictureBorderService::class)
            ->shouldReceive('getAll')->andReturn(new EloquentCollection());

        $this->mock(IConfigService::class);

        $response = $this->post('/settings/profile', []);

        $response->assertStatus(200)->assertJsonStructure(['user', 'borders']);
    }
}
