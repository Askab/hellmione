<?php

namespace Tests\Feature\Controllers\Customize;

use App\Models\Theme;
use App\Models\User;
use App\Services\Interfaces\Customize\IThemeService;
use App\Validators\Interfaces\Customize\IThemeValidator;
use Tests\TestCase;

class ThemeControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // create — validation error uses 'messages' key (plural), service error uses 'message' (singular)

    public function test_create_returns_200_with_messages_key_on_validation_error(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => true, 'data' => ['name required']]);

        $this->mock(IThemeService::class);

        $response = $this->post('/theme/create', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', true)
            ->assertJsonStructure(['messages']);
    }

    public function test_create_returns_success_message_when_service_creates_theme(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['name' => 'Dark', 'data' => '{}']]);

        $this->mock(IThemeService::class)
            ->shouldReceive('create')->andReturn(new Theme());

        $response = $this->post('/theme/create', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', false)
            ->assertJsonStructure(['message']);
    }

    public function test_create_returns_error_message_when_service_fails(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['name' => 'Dark', 'data' => '{}']]);

        $this->mock(IThemeService::class)
            ->shouldReceive('create')->andReturn(null);

        $response = $this->post('/theme/create', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', true)
            ->assertJsonStructure(['message']);
    }

    // setActive

    public function test_set_active_returns_200_with_messages_key_on_validation_error(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateSetActive')
            ->andReturn(['error' => true, 'data' => ['id required']]);

        $this->mock(IThemeService::class);

        $response = $this->post('/theme/set-active', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', true)
            ->assertJsonStructure(['messages']);
    }

    public function test_set_active_returns_success_when_service_activates_theme(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateSetActive')
            ->andReturn(['error' => false, 'data' => ['id' => 3]]);

        $this->mock(IThemeService::class)
            ->shouldReceive('setActive')->with(3)->andReturn(true);

        $response = $this->post('/theme/set-active', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    public function test_set_active_returns_error_when_service_fails(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateSetActive')
            ->andReturn(['error' => false, 'data' => ['id' => 3]]);

        $this->mock(IThemeService::class)
            ->shouldReceive('setActive')->with(3)->andReturn(false);

        $response = $this->post('/theme/set-active', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }

    // delete

    public function test_delete_returns_400_with_messages_key_on_validation_error(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => true, 'data' => ['id required']]);

        $this->mock(IThemeService::class);

        $response = $this->post('/theme/delete', []);

        $response->assertStatus(400)
            ->assertJsonPath('error', true)
            ->assertJsonStructure(['messages']);
    }

    public function test_delete_returns_success_when_theme_is_deleted(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 5]]);

        $this->mock(IThemeService::class)
            ->shouldReceive('delete')->with(5)->andReturn(true);

        $response = $this->post('/theme/delete', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    public function test_delete_returns_error_when_service_delete_fails(): void
    {
        $this->mock(IThemeValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 5]]);

        $this->mock(IThemeService::class)
            ->shouldReceive('delete')->with(5)->andReturn(false);

        $response = $this->post('/theme/delete', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }
}
