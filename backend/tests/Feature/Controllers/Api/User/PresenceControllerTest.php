<?php

namespace Tests\Feature\Controllers\Api\User;

use App\Events\PrivateWebsocket;
use App\Models\Group;
use App\Models\User;
use App\Models\UsersUsersConnection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class PresenceControllerTest extends TestCase
{
    use RefreshDatabase;

    private const AVAILABLE = 1;

    private const BUSY = 3;

    private const INVISIBLE = 4;

    private const OFFLINE = 7;

    private User $me;

    private User $friend;

    private User $stranger;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        Event::fake([PrivateWebsocket::class]);
        $this->me = User::factory()->create(['user_status_id' => self::OFFLINE, 'user_preferred_status_id' => self::BUSY]);
        $this->friend = User::factory()->create(['user_status_id' => self::OFFLINE]);
        $this->stranger = User::factory()->create(['user_status_id' => self::OFFLINE]);
        UsersUsersConnection::create(['requester_id' => $this->me->id, 'receiver_id' => $this->friend->id, 'is_accepted' => true]);
        $this->actingAs($this->me, 'sanctum');
    }

    private function statusOf(User $user): int
    {
        return (int) $user->fresh()->user_status_id;
    }

    /** status_ids sent to a user about me */
    private function updatesFor(User $user): array
    {
        return Event::dispatched(PrivateWebsocket::class, fn ($event) => $event->type() === 'user.statusUpdated'
            && $event->broadcastOn()->name === 'private-websocket.user.'.$user->id)
            ->map(fn ($dispatch) => $dispatch[0]->data()['status_id'])->values()->all();
    }

    public function test_a_heartbeat_brings_me_online_with_my_chosen_status_and_tells_friends_only(): void
    {
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1'])->assertNoContent();

        $this->assertSame(self::BUSY, $this->statusOf($this->me));
        $this->assertNotNull($this->me->fresh()->last_seen_at);
        $this->assertSame([self::BUSY], $this->updatesFor($this->friend));
        $this->assertSame([], $this->updatesFor($this->stranger));

        // Further heartbeats change nothing
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1'])->assertNoContent();
        $this->assertSame([self::BUSY], $this->updatesFor($this->friend));
    }

    public function test_group_mates_see_my_status_too(): void
    {
        $group = Group::create(['creator_id' => $this->me->id, 'type' => 2, 'name' => 'G']);
        $group->members()->attach([$this->me->id, $this->stranger->id]);

        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);

        $this->assertSame([self::BUSY], $this->updatesFor($this->stranger));
    }

    public function test_i_go_offline_when_my_last_tab_closes(): void
    {
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-2']);

        $this->postJson('/api/presence/leave', ['tab_id' => 'tab-1'])->assertNoContent();
        $this->assertSame(self::BUSY, $this->statusOf($this->me));

        $this->postJson('/api/presence/leave', ['tab_id' => 'tab-2'])->assertNoContent();
        $this->assertSame(self::OFFLINE, $this->statusOf($this->me));
        $this->assertSame([self::BUSY, self::OFFLINE], $this->updatesFor($this->friend));
    }

    public function test_silent_users_are_pruned_offline(): void
    {
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);
        $alive = User::factory()->create(['user_status_id' => self::AVAILABLE, 'last_seen_at' => now()]);

        $this->travel(2)->minutes();
        $alive->forceFill(['last_seen_at' => now()])->saveQuietly();
        $this->artisan('app:prune-presence')->expectsOutput('Offline: 1')->assertSuccessful();

        $this->assertSame(self::OFFLINE, $this->statusOf($this->me));
        $this->assertSame(self::AVAILABLE, $this->statusOf($alive));
    }

    public function test_invisible_looks_offline_to_others_but_my_tabs_know(): void
    {
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);

        $this->patchJson('/api/profile/status', ['status_id' => self::INVISIBLE])
            ->assertOk()
            ->assertExactJson(['status_id' => self::OFFLINE, 'preferred_status_id' => self::INVISIBLE, 'status_text' => '']);

        $this->assertSame(self::OFFLINE, last($this->updatesFor($this->friend)));
        $mine = Event::dispatched(PrivateWebsocket::class, fn ($event) => $event->broadcastOn()->name === 'private-websocket.user.'.$this->me->id)->last()[0]->data();
        $this->assertSame(self::INVISIBLE, $mine['preferred_status_id']);
        $this->assertArrayNotHasKey('preferred_status_id', Event::dispatched(PrivateWebsocket::class, fn ($event) => $event->broadcastOn()->name === 'private-websocket.user.'.$this->friend->id)->last()[0]->data());

        // Heartbeats keep an invisible user offline
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);
        $this->assertSame(self::OFFLINE, $this->statusOf($this->me));
    }

    public function test_sets_the_personal_message(): void
    {
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);

        $this->patchJson('/api/profile/status', ['status_text' => '  tmr moto baal  '])
            ->assertOk()
            ->assertJsonPath('status_text', 'tmr moto baal')
            ->assertJsonPath('status_id', self::BUSY);

        $this->assertSame('tmr moto baal', $this->me->fresh()->status_text);
        $sent = Event::dispatched(PrivateWebsocket::class, fn ($event) => $event->broadcastOn()->name === 'private-websocket.user.'.$this->friend->id)->last()[0]->data();
        $this->assertSame('tmr moto baal', $sent['status_text']);

        $this->patchJson('/api/profile/status', ['status_text' => ''])->assertOk()->assertJsonPath('status_text', '');
        $this->assertNull($this->me->fresh()->status_text);
    }

    public function test_choosing_a_status_while_no_tab_is_open_keeps_me_offline(): void
    {
        $this->patchJson('/api/profile/status', ['status_id' => self::AVAILABLE])->assertOk()->assertJsonPath('status_id', self::OFFLINE);

        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'tab-1']);
        $this->assertSame(self::AVAILABLE, $this->statusOf($this->me));
    }

    public function test_validation(): void
    {
        $this->patchJson('/api/profile/status', ['status_id' => self::OFFLINE])->assertStatus(422)->assertJsonValidationErrors('status_id');
        $this->patchJson('/api/profile/status', ['status_text' => str_repeat('x', 301)])->assertStatus(422)->assertJsonValidationErrors('status_text');
        $this->postJson('/api/presence/heartbeat', ['tab_id' => 'bad id!'])->assertStatus(422)->assertJsonValidationErrors('tab_id');
        $this->postJson('/api/presence/leave', [])->assertStatus(422)->assertJsonValidationErrors('tab_id');
    }
}
