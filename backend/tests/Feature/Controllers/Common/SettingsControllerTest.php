<?php

namespace Tests\Feature\Controllers\Common;

use App\Models\User;
use App\Services\Interfaces\Common\ISettingsService;
use App\Validators\Interfaces\Common\ISettingsValidator;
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

    public function test_set_returns_200_with_error_true_on_validation_failure(): void
    {
        $this->mock(ISettingsValidator::class)
            ->shouldReceive('validateSet')
            ->andReturn(['error' => true, 'data' => ['messages' => ['key required']]]);

        $this->mock(ISettingsService::class);

        $response = $this->post('/user/settings/set', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }

    public function test_set_returns_success_when_service_returns_truthy(): void
    {
        $this->mock(ISettingsValidator::class)
            ->shouldReceive('validateSet')
            ->andReturn(['error' => false, 'data' => ['key' => 'theme', 'value' => 1]]);

        $this->mock(ISettingsService::class)
            ->shouldReceive('set')->with('theme', 1)->andReturn(true);

        $response = $this->post('/user/settings/set', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    public function test_set_returns_error_when_service_returns_false(): void
    {
        $this->mock(ISettingsValidator::class)
            ->shouldReceive('validateSet')
            ->andReturn(['error' => false, 'data' => ['key' => 'theme', 'value' => 1]]);

        $this->mock(ISettingsService::class)
            ->shouldReceive('set')->with('theme', 1)->andReturn(false);

        $response = $this->post('/user/settings/set', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }
}
