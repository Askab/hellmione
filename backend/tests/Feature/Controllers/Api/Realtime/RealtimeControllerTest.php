<?php

namespace Tests\Feature\Controllers\Api\Realtime;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RealtimeControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_config_returns_public_pusher_settings_only(): void
    {
        config([
            'broadcasting.connections.pusher.key' => 'public-key',
            'broadcasting.connections.pusher.secret' => 'top-secret',
            'broadcasting.connections.pusher.options.cluster' => 'eu',
        ]);
        $this->actingAs(User::factory()->create(), 'sanctum');

        $response = $this->getJson('/api/realtime/config')
            ->assertOk()
            ->assertExactJson([
                'broadcaster' => 'pusher',
                'key' => 'public-key',
                'cluster' => 'eu',
                'auth_endpoint' => '/broadcasting/auth',
            ]);

        $this->assertStringNotContainsString('top-secret', $response->getContent());
    }

    public function test_config_requires_authentication(): void
    {
        $this->getJson('/api/realtime/config')->assertUnauthorized();
    }
}
