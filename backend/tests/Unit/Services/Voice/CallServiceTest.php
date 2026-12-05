<?php

namespace Tests\Unit\Services\Voice;

use App\Exceptions\CallFullException;
use App\Services\Voice\CallService;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class CallServiceTest extends TestCase
{
    private CallService $calls;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        $this->calls = new CallService;
    }

    public function test_join_starts_a_call_with_media_flags(): void
    {
        $call = $this->calls->join(5, 1, ['muted' => true]);

        $this->assertSame(5, $call['group_id']);
        $this->assertSame([1], array_keys($call['participants']));
        $this->assertTrue($call['participants'][1]['muted']);
        $this->assertFalse($call['participants'][1]['deafened']);
        $this->assertTrue($this->calls->isInCall(5, 1));
    }

    public function test_more_participants_join_the_same_call(): void
    {
        $first = $this->calls->join(5, 1);
        $this->travel(2)->seconds();
        $call = $this->calls->join(5, 2);

        $this->assertSame([1, 2], array_keys($call['participants']));
        $this->assertSame($first['started_at'], $call['started_at']);
    }

    public function test_rejoining_keeps_the_join_time(): void
    {
        $joinedAt = $this->calls->join(5, 1)['participants'][1]['joined_at'];
        $this->travel(5)->seconds();

        $this->assertSame($joinedAt, $this->calls->join(5, 1)['participants'][1]['joined_at']);
    }

    public function test_call_is_limited_to_max_participants(): void
    {
        config(['webrtc.max_participants' => 2]);
        $this->calls->join(5, 1);
        $this->calls->join(5, 2);

        // Rejoining is fine
        $this->calls->join(5, 2);

        $this->expectException(CallFullException::class);
        $this->calls->join(5, 3);
    }

    public function test_leave_removes_the_participant_and_ends_empty_calls(): void
    {
        $this->calls->join(5, 1);
        $this->calls->join(5, 2);

        $this->assertSame([2], array_keys($this->calls->leave(5, 1)['participants']));
        $this->assertNull($this->calls->leave(5, 2));
        $this->assertNull($this->calls->getCall(5));
    }

    public function test_silent_participants_are_dropped_after_the_ttl(): void
    {
        $this->calls->join(5, 1);
        $this->calls->join(5, 2);

        $this->travel(30)->seconds();
        $this->calls->heartbeat(5, 2);
        $this->travel(20)->seconds();

        $this->assertSame([2], array_keys($this->calls->getCall(5)['participants']));
        $this->assertNull($this->calls->currentCallOf(1));
    }

    public function test_heartbeat_updates_media_and_rejects_non_participants(): void
    {
        $this->calls->join(5, 1);

        $call = $this->calls->heartbeat(5, 1, ['muted' => true, 'deafened' => true]);

        $this->assertTrue($call['participants'][1]['deafened']);
        $this->assertNull($this->calls->heartbeat(5, 2));
        $this->assertNull($this->calls->heartbeat(6, 1));
    }

    public function test_joining_another_call_leaves_the_previous_one(): void
    {
        $this->calls->join(5, 1);
        $this->calls->join(5, 2);

        $this->calls->join(6, 1);

        $this->assertSame(6, $this->calls->currentCallOf(1));
        $this->assertSame([2], array_keys($this->calls->getCall(5)['participants']));
    }

    public function test_active_calls_of_groups(): void
    {
        $this->calls->join(5, 1);
        $this->calls->join(5, 2);
        $this->calls->join(7, 3);

        $this->assertSame([
            5 => ['user_ids' => [1, 2], 'live' => false],
            7 => ['user_ids' => [3], 'live' => false],
        ], $this->calls->activeCalls([5, 6, 7]));
    }

    public function test_active_call_is_live_while_someone_shares_the_screen(): void
    {
        $this->calls->join(5, 1);
        $this->calls->join(5, 2, ['screen' => true]);

        $this->assertTrue($this->calls->activeCalls([5])[5]['live']);

        $this->calls->heartbeat(5, 2, ['screen' => false]);

        $this->assertFalse($this->calls->activeCalls([5])[5]['live']);
    }

    public function test_signal_can_be_taken_once_by_its_recipient(): void
    {
        $id = $this->calls->storeSignal(5, 1, 2, ['type' => 'offer', 'sdp' => 'v=0']);

        $this->assertNull($this->calls->takeSignal($id, 3));

        $taken = $this->calls->takeSignal($id, 2);
        $this->assertSame(['type' => 'offer', 'sdp' => 'v=0'], $taken['signal']);
        $this->assertSame(1, $taken['from']);

        $this->assertNull($this->calls->takeSignal($id, 2));
    }

    public function test_signal_expires(): void
    {
        $id = $this->calls->storeSignal(5, 1, 2, ['type' => 'answer', 'sdp' => 'v=0']);

        $this->travel(config('webrtc.signal_ttl') + 1)->seconds();

        $this->assertNull($this->calls->takeSignal($id, 2));
    }

    public function test_ice_servers_with_stun_only(): void
    {
        config(['webrtc.stun_urls' => ['stun:a:3478'], 'webrtc.turn.urls' => []]);

        $this->assertSame([['urls' => ['stun:a:3478']]], $this->calls->iceServers(1));
    }

    public function test_ice_servers_with_static_turn_credentials(): void
    {
        config([
            'webrtc.stun_urls' => [],
            'webrtc.turn' => ['urls' => ['turn:t:3478'], 'secret' => null, 'ttl' => 60, 'username' => 'u', 'credential' => 'p'],
        ]);

        $this->assertSame([['urls' => ['turn:t:3478'], 'username' => 'u', 'credential' => 'p']], $this->calls->iceServers(1));
    }

    public function test_ice_servers_with_short_lived_turn_credentials(): void
    {
        config([
            'webrtc.stun_urls' => [],
            'webrtc.turn' => ['urls' => ['turn:t:3478'], 'secret' => 's3cret', 'ttl' => 3600, 'username' => null, 'credential' => null],
        ]);

        $server = $this->calls->iceServers(42)[0];

        [$expires, $user] = explode(':', $server['username']);
        $this->assertSame('42', $user);
        $this->assertSame(now()->timestamp + 3600, (int) $expires);
        $this->assertSame(base64_encode(hash_hmac('sha1', $server['username'], 's3cret', true)), $server['credential']);
    }
}
