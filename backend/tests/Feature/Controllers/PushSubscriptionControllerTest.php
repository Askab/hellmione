<?php

namespace Tests\Feature\Controllers;

use App\Models\User;
use Tests\TestCase;

class PushSubscriptionControllerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
    }

    public function test_update_returns_false_when_not_authenticated(): void
    {
        $response = $this->post('/push-subscription', []);

        $response->assertStatus(200)->assertJson(['success' => false]);
    }

    public function test_update_returns_422_when_endpoint_is_missing(): void
    {
        $user = User::factory()->make(['id' => 1]);
        $this->actingAs($user);

        // postJson sets Accept: application/json so validation returns 422 instead of redirect
        $response = $this->postJson('/push-subscription', [
            'keys' => ['auth' => 'auth_key', 'p256dh' => 'p256dh_key'],
        ]);

        $response->assertStatus(422);
    }

    public function test_update_returns_422_when_keys_are_missing(): void
    {
        $user = User::factory()->make(['id' => 1]);
        $this->actingAs($user);

        $response = $this->postJson('/push-subscription', [
            'endpoint' => 'https://example.com/endpoint',
        ]);

        $response->assertStatus(422);
    }
}
