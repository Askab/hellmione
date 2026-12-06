<?php

namespace Tests\Feature\Controllers\Api\User;

use App\Events\PrivateWebsocket;
use App\Models\Group;
use App\Models\User;
use App\Models\UsersUsersConnection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class FriendControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $me;

    private User $leon;

    protected function setUp(): void
    {
        parent::setUp();
        Event::fake([PrivateWebsocket::class]);
        $this->me = User::factory()->create(['name' => 'Santy', 'email' => 'santy@example.com']);
        $this->leon = User::factory()->create(['name' => 'Leon', 'email' => 'leon@example.com', 'status_text' => 'Hunting zombies']);
        $this->actingAs($this->me, 'sanctum');
    }

    private function connect(User $from, User $to, bool $accepted = false): void
    {
        UsersUsersConnection::create(['requester_id' => $from->id, 'receiver_id' => $to->id, 'is_accepted' => $accepted]);
    }

    private function notified(User $user): bool
    {
        return Event::dispatched(PrivateWebsocket::class, fn ($event) => $event->type() === 'friend.updated'
            && $event->broadcastOn()->name === 'private-websocket.user.'.$user->id)->isNotEmpty();
    }

    public function test_lists_friends_and_requests_in_both_directions(): void
    {
        $ada = User::factory()->create(['name' => 'Ada']);
        $zed = User::factory()->create(['name' => 'Zed']);
        $asker = User::factory()->create(['name' => 'Asker']);
        $asked = User::factory()->create(['name' => 'Asked']);
        $this->connect($this->me, $zed, true);
        $this->connect($ada, $this->me, true);
        $this->connect($this->leon, $this->me, true);
        $this->connect($asker, $this->me);
        $this->connect($this->me, $asked);

        $response = $this->getJson('/api/friends')->assertOk();

        $this->assertSame(['Ada', 'Leon', 'Zed'], array_column($response->json('friends'), 'name'));
        $this->assertSame('Hunting zombies', $response->json('friends.1.status_text'));
        $this->assertSame(['Asker'], array_column($response->json('incoming'), 'name'));
        $this->assertNotNull($response->json('incoming.0.requested_at'));
        $this->assertSame(['Asked'], array_column($response->json('outgoing'), 'name'));
        $this->assertArrayNotHasKey('email', $response->json('friends.0'));
    }

    public function test_sends_a_request_by_exact_email_and_notifies_both(): void
    {
        $this->postJson('/api/friends/requests', ['email' => 'leon@example.com'])
            ->assertCreated()
            ->assertExactJson(['result' => 'requested']);

        $this->assertDatabaseHas('users_users_connections', ['requester_id' => $this->me->id, 'receiver_id' => $this->leon->id, 'is_accepted' => false]);
        $this->assertTrue($this->notified($this->leon));
        $this->assertTrue($this->notified($this->me));
    }

    public function test_a_request_to_someone_who_asked_me_becomes_a_friendship(): void
    {
        $this->connect($this->leon, $this->me);

        $this->postJson('/api/friends/requests', ['email' => 'leon@example.com'])->assertCreated()->assertExactJson(['result' => 'accepted']);

        $this->assertSame(1, UsersUsersConnection::where('is_accepted', true)->count());
    }

    public function test_request_rules(): void
    {
        $this->postJson('/api/friends/requests', ['email' => 'nobody@example.com'])->assertStatus(422)->assertJsonPath('errors.email.0', 'Nobody uses this email address.');
        $this->postJson('/api/friends/requests', ['email' => 'santy@example.com'])->assertStatus(422)->assertJsonPath('errors.email.0', 'You cannot add yourself.');
        $this->postJson('/api/friends/requests', ['email' => 'not an email'])->assertStatus(422)->assertJsonValidationErrors('email');

        $this->connect($this->me, $this->leon);
        $this->postJson('/api/friends/requests', ['email' => 'leon@example.com'])->assertStatus(422)->assertJsonPath('errors.email.0', 'You have already sent a request to this user.');

        UsersUsersConnection::query()->update(['is_accepted' => true]);
        $this->postJson('/api/friends/requests', ['email' => 'leon@example.com'])->assertStatus(422)->assertJsonPath('errors.email.0', 'You are already friends.');
    }

    public function test_accepts_and_declines_only_requests_sent_to_me(): void
    {
        $this->connect($this->leon, $this->me);
        $other = User::factory()->create();
        $this->connect($this->me, $other);

        // My own request can't be accepted by me
        $this->postJson("/api/friends/requests/{$other->id}/accept")->assertNotFound();

        $this->postJson("/api/friends/requests/{$this->leon->id}/accept")->assertNoContent();
        $this->assertDatabaseHas('users_users_connections', ['requester_id' => $this->leon->id, 'is_accepted' => true]);
        $this->assertTrue($this->notified($this->leon));

        // Already accepted
        $this->postJson("/api/friends/requests/{$this->leon->id}/decline")->assertNotFound();

        $asker = User::factory()->create();
        $this->connect($asker, $this->me);
        $this->postJson("/api/friends/requests/{$asker->id}/decline")->assertNoContent();
        $this->assertDatabaseMissing('users_users_connections', ['requester_id' => $asker->id]);
    }

    public function test_cancels_my_sent_request(): void
    {
        $this->connect($this->me, $this->leon);

        $this->deleteJson("/api/friends/requests/{$this->leon->id}")->assertNoContent();

        $this->assertDatabaseCount('users_users_connections', 0);
        $this->assertTrue($this->notified($this->leon));
        $this->deleteJson("/api/friends/requests/{$this->leon->id}")->assertNotFound();
    }

    public function test_removes_a_friend_in_either_direction(): void
    {
        $this->connect($this->leon, $this->me, true);

        $this->deleteJson("/api/friends/{$this->leon->id}")->assertNoContent();

        $this->assertDatabaseCount('users_users_connections', 0);
        $this->deleteJson("/api/friends/{$this->leon->id}")->assertNotFound();
    }

    public function test_opens_the_private_conversation_once(): void
    {
        $this->connect($this->me, $this->leon, true);
        // A group of the same two people is not their private conversation
        $group = Group::create(['creator_id' => $this->me->id, 'type' => 2, 'name' => 'Duo']);
        $group->members()->attach([$this->me->id, $this->leon->id]);

        $first = $this->postJson("/api/friends/{$this->leon->id}/conversation")->assertOk()->json('group_id');
        $second = $this->postJson("/api/friends/{$this->leon->id}/conversation")->assertOk()->json('group_id');

        $this->assertNotSame($group->id, $first);
        $this->assertSame($first, $second);
        $this->getJson("/api/groups/{$first}")->assertOk()->assertJsonPath('type', 'conversation');
        $this->getJson('/api/groups')->assertJsonFragment(['name' => 'Leon']);
    }

    public function test_conversations_only_with_friends(): void
    {
        $this->connect($this->me, $this->leon);

        $this->postJson("/api/friends/{$this->leon->id}/conversation")->assertNotFound();
    }

    public function test_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/friends')->assertUnauthorized();
    }
}
