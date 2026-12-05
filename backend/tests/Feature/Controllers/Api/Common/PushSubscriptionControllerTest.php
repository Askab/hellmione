<?php

namespace Tests\Feature\Controllers\Api\Common;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PushSubscriptionControllerTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/abc123';

    private function payload(array $overrides = []): array
    {
        return array_replace_recursive([
            'endpoint' => self::ENDPOINT,
            'keys' => ['auth' => 'auth-key', 'p256dh' => 'p256dh-key'],
        ], $overrides);
    }

    public function test_saves_subscription_for_current_user(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum');

        $this->postJson('/api/push-subscription', $this->payload())->assertNoContent();

        $this->assertTrue($user->pushSubscriptions()->where('endpoint', self::ENDPOINT)->exists());
    }

    public function test_updates_existing_subscription_instead_of_duplicating(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user, 'sanctum');

        $this->postJson('/api/push-subscription', $this->payload())->assertNoContent();
        $this->postJson('/api/push-subscription', $this->payload(['keys' => ['auth' => 'new']]))->assertNoContent();

        $this->assertSame(1, $user->pushSubscriptions()->count());
    }

    public function test_rejects_non_https_endpoint_and_missing_keys(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->postJson('/api/push-subscription', ['endpoint' => 'http://evil.test/x'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['endpoint', 'keys.auth', 'keys.p256dh']);
    }

    public function test_deletes_subscription(): void
    {
        $user = User::factory()->create();
        $user->updatePushSubscription(self::ENDPOINT, 'p', 'a');
        $this->actingAs($user, 'sanctum');

        $this->deleteJson('/api/push-subscription', ['endpoint' => self::ENDPOINT])->assertNoContent();

        $this->assertSame(0, $user->pushSubscriptions()->count());
    }

    public function test_requires_authentication(): void
    {
        $this->postJson('/api/push-subscription', $this->payload())->assertUnauthorized();
    }
}
