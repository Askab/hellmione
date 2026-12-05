<?php

namespace Tests\Feature\Controllers\Api\Voice;

use App\Events\PrivateWebsocket;
use App\Models\GroupsUsersConnection;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Tests\Feature\Controllers\Api\Message\ChatApiTestCase;

class CallControllerTest extends ChatApiTestCase
{
    private User $friend;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        Event::fake([PrivateWebsocket::class]);
        $this->friend = User::factory()->create(['name' => 'Leon']);
    }

    private function joinAs(User $user, int $groupId, array $media = [])
    {
        $this->actingAs($user, 'sanctum');

        return $this->postJson("/api/groups/{$groupId}/call/join", $media);
    }

    private function eventsOfType(string $type)
    {
        return Event::dispatched(PrivateWebsocket::class)->map(fn ($dispatch) => $dispatch[0])->filter(fn ($event) => $event->type() === $type);
    }

    public function test_join_returns_the_call_and_ice_servers_and_notifies_members(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);

        $this->joinAs($this->me, $group->id, ['muted' => true])
            ->assertOk()
            ->assertJsonPath('call.group_id', $group->id)
            ->assertJsonPath('call.participants.0.user_id', $this->me->id)
            ->assertJsonPath('call.participants.0.muted', true)
            ->assertJsonStructure(['ice_servers' => [['urls']]]);

        $updates = $this->eventsOfType('call.updated');
        $this->assertCount(2, $updates);
        $updates->each(fn ($event) => $this->assertSame(['group_id' => $group->id], $event->data()));
    }

    public function test_show_returns_null_without_a_call(): void
    {
        $group = $this->makeGroup([$this->me]);

        $this->getJson("/api/groups/{$group->id}/call")->assertOk()->assertExactJson(['call' => null]);
    }

    public function test_requires_membership(): void
    {
        $group = $this->makeGroup([$this->friend]);

        $this->getJson("/api/groups/{$group->id}/call")->assertNotFound();
        $this->postJson("/api/groups/{$group->id}/call/join")->assertNotFound();
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => 'x'])->assertNotFound();
    }

    public function test_full_call_returns_409(): void
    {
        config(['webrtc.max_participants' => 1]);
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id)->assertOk();

        $this->joinAs($this->me, $group->id)->assertStatus(409);
    }

    public function test_joining_another_call_notifies_the_previous_group(): void
    {
        $first = $this->makeGroup([$this->me, $this->friend], name: 'First');
        $second = $this->makeGroup([$this->me], name: 'Second');
        $this->joinAs($this->me, $first->id);
        Event::fake([PrivateWebsocket::class]);

        $this->joinAs($this->me, $second->id)->assertOk();

        $groups = $this->eventsOfType('call.updated')->map(fn ($event) => $event->data()['group_id'])->unique()->values()->all();
        $this->assertEqualsCanonicalizing([$first->id, $second->id], $groups);
        $this->getJson("/api/groups/{$first->id}/call")->assertJsonPath('call', null);
    }

    public function test_leave_removes_me_and_notifies(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->me, $group->id);
        $this->joinAs($this->friend, $group->id);
        Event::fake([PrivateWebsocket::class]);

        $this->actingAs($this->me, 'sanctum');
        $this->postJson("/api/groups/{$group->id}/call/leave")
            ->assertOk()
            ->assertJsonPath('call.participants.0.user_id', $this->friend->id)
            ->assertJsonCount(1, 'call.participants');

        $this->assertCount(2, $this->eventsOfType('call.updated'));
    }

    public function test_heartbeat_notifies_only_when_media_changes(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);

        $this->postJson("/api/groups/{$group->id}/call/heartbeat", ['muted' => false])->assertOk();
        $this->assertCount(0, $this->eventsOfType('call.updated'));

        $this->postJson("/api/groups/{$group->id}/call/heartbeat", ['muted' => true])
            ->assertOk()
            ->assertJsonPath('call.participants.0.muted', true);
        $this->assertCount(2, $this->eventsOfType('call.updated'));
    }

    public function test_heartbeat_returns_404_when_not_in_the_call(): void
    {
        $group = $this->makeGroup([$this->me]);

        $this->postJson("/api/groups/{$group->id}/call/heartbeat")->assertNotFound();
    }

    public function test_offer_goes_through_a_one_time_mailbox_to_the_recipient_only(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => 'v=0 offer'])
            ->assertStatus(202);

        $signals = $this->eventsOfType('call.signal');
        $this->assertCount(1, $signals);
        $event = $signals->first();
        $this->assertSame('private-websocket.user.'.$this->friend->id, $event->broadcastOn()->name);
        $this->assertSame(['group_id', 'from', 'type', 'signal_id'], array_keys($event->data()));
        $this->assertStringNotContainsString('v=0 offer', json_encode($event->broadcastWith()));

        $signalId = $event->data()['signal_id'];
        $this->getJson("/api/calls/signals/{$signalId}")->assertNotFound();

        $this->actingAs($this->friend, 'sanctum');
        $this->getJson("/api/calls/signals/{$signalId}")
            ->assertOk()
            ->assertExactJson(['group_id' => $group->id, 'from' => $this->me->id, 'type' => 'offer', 'sdp' => 'v=0 offer', 'streams' => []]);
        $this->getJson("/api/calls/signals/{$signalId}")->assertNotFound();
    }

    public function test_the_sdp_is_kept_byte_for_byte(): void
    {
        // Browsers reject an SDP without its final line break (TrimStrings must skip it)
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);
        $sdp = 'v=0
o=- 1 2 IN IP4 127.0.0.1
a=end-of-candidates  
';

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'answer', 'sdp' => $sdp])
            ->assertStatus(202);

        $signalId = $this->eventsOfType('call.signal')->first()->data()['signal_id'];
        $this->actingAs($this->friend, 'sanctum');
        $this->assertSame($sdp, $this->getJson("/api/calls/signals/{$signalId}")->json('sdp'));
    }

    public function test_signaling_has_its_own_rate_limit(): void
    {
        // Unnamed throttles share one counter per user unless they have a prefix:
        // signals must not use up the join (20/min) or typing (30/min) limits
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        $candidate = ['candidate' => 'candidate:1 1 udp 2122260223 10.0.0.1 5000 typ host', 'sdpMid' => '0', 'sdpMLineIndex' => 0];

        for ($i = 0; $i < 35; $i++) {
            $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'candidate', 'candidate' => $candidate])
                ->assertStatus(202);
        }

        $this->postJson("/api/groups/{$group->id}/typing")->assertSuccessful();
        $this->joinAs($this->me, $group->id)->assertOk();
    }

    public function test_ice_candidates_are_sent_inline(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);

        $candidate = ['candidate' => 'candidate:1 1 udp 2122260223 10.0.0.1 5000 typ host', 'sdpMid' => '0', 'sdpMLineIndex' => 0];
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'candidate', 'candidate' => $candidate + ['evil' => 'x']])
            ->assertStatus(202);

        $this->assertSame(
            ['group_id' => $group->id, 'from' => $this->me->id, 'type' => 'candidate', 'candidate' => $candidate],
            $this->eventsOfType('call.signal')->first()->data()
        );
    }

    public function test_signals_need_both_users_in_the_call(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->me, $group->id);

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => 'x'])->assertStatus(409);
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->me->id, 'type' => 'offer', 'sdp' => 'x'])->assertStatus(409);
    }

    public function test_signal_validation(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->me, $group->id);

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'hello'])
            ->assertStatus(422)->assertJsonValidationErrors('type');
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer'])
            ->assertStatus(422)->assertJsonValidationErrors('sdp');
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'candidate'])
            ->assertStatus(422)->assertJsonValidationErrors('candidate');
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => str_repeat('x', 100_001)])
            ->assertStatus(422)->assertJsonValidationErrors('sdp');
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => 'x', 'streams' => ['abc' => 'microphone']])
            ->assertStatus(422)->assertJsonValidationErrors('streams.abc');
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => 'x', 'streams' => [str_repeat('a', 101) => 'camera']])
            ->assertStatus(422)->assertJsonValidationErrors('streams');
    }

    public function test_offer_carries_which_stream_is_the_camera_and_which_the_screen(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);
        $streams = ['{cam-stream}' => 'camera', 'screen-stream' => 'screen'];

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'offer', 'sdp' => 'v=0', 'streams' => $streams])
            ->assertStatus(202);
        $signalId = $this->eventsOfType('call.signal')->first()->data()['signal_id'];

        $this->actingAs($this->friend, 'sanctum');
        $this->getJson("/api/calls/signals/{$signalId}")->assertOk()->assertJsonPath('streams', $streams);
    }

    public function test_an_answer_without_streams_has_an_empty_stream_map(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'answer', 'sdp' => 'v=0'])->assertStatus(202);
        $signalId = $this->eventsOfType('call.signal')->first()->data()['signal_id'];

        $this->actingAs($this->friend, 'sanctum');
        // An object, not a list: the client looks streams up by id
        $this->assertStringContainsString('"streams":{}', $this->getJson("/api/calls/signals/{$signalId}")->assertOk()->getContent());
    }

    public function test_watch_and_unwatch_are_sent_inline(): void
    {
        $group = $this->makeGroup([$this->me, $this->friend]);
        $this->joinAs($this->friend, $group->id);
        $this->joinAs($this->me, $group->id);
        Event::fake([PrivateWebsocket::class]);

        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'watch'])->assertStatus(202);
        $this->postJson("/api/groups/{$group->id}/call/signal", ['to' => $this->friend->id, 'type' => 'unwatch'])->assertStatus(202);

        $this->assertSame(
            [
                ['group_id' => $group->id, 'from' => $this->me->id, 'type' => 'watch'],
                ['group_id' => $group->id, 'from' => $this->me->id, 'type' => 'unwatch'],
            ],
            $this->eventsOfType('call.signal')->map(fn ($event) => $event->data())->values()->all()
        );
    }

    public function test_active_lists_calls_of_my_groups_only(): void
    {
        $mine = $this->makeGroup([$this->me, $this->friend], name: 'Mine');
        $other = $this->makeGroup([$this->friend], name: 'Other');
        $this->joinAs($this->friend, $mine->id);
        $stranger = User::factory()->create();
        GroupsUsersConnection::create(['group_id' => $other->id, 'user_id' => $stranger->id]);
        $this->joinAs($stranger, $other->id);

        $this->actingAs($this->me, 'sanctum');
        $this->getJson('/api/calls/active')
            ->assertOk()
            ->assertExactJson(['calls' => [['group_id' => $mine->id, 'participant_ids' => [$this->friend->id], 'live' => false]]]);
    }
}
