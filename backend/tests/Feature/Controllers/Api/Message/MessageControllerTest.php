<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Events\PrivateWebsocket;
use App\Models\GroupsUsersConnection;
use App\Models\User;
use Illuminate\Support\Facades\Event;

class MessageControllerTest extends ChatApiTestCase
{
    // ── index ────────────────────────────────────────────────────────────────

    public function test_index_returns_messages_oldest_first_with_author(): void
    {
        $friend = User::factory()->create(['name' => 'Leon']);
        $group = $this->makeGroup([$this->me, $friend]);
        $first = $this->makeMessage($group, $friend, '<p>first</p>');
        $second = $this->makeMessage($group, $this->me, '<p>second</p>');

        $this->getJson("/api/groups/{$group->id}/messages")
            ->assertOk()
            ->assertJsonPath('0.id', $first->id)
            ->assertJsonPath('0.author.name', 'Leon')
            ->assertJsonPath('0.is_own', false)
            ->assertJsonPath('1.id', $second->id)
            ->assertJsonPath('1.is_own', true)
            ->assertJsonMissingPath('0.author.email');
    }

    public function test_index_pages_by_id_without_repeating_messages(): void
    {
        $group = $this->makeGroup([$this->me]);
        $created = now();
        $ids = collect(range(1, 35))->map(
            fn ($i) => $this->makeMessage($group, $this->me, "<p>{$i}</p>", ['created_at' => $created])->id
        );

        $latest = $this->getJson("/api/groups/{$group->id}/messages")->assertOk()->json();
        $this->assertCount(30, $latest);
        $this->assertSame($ids->slice(5)->values()->all(), array_column($latest, 'id'));

        $older = $this->getJson("/api/groups/{$group->id}/messages?before={$latest[0]['id']}")->assertOk()->json();
        $this->assertSame($ids->take(5)->values()->all(), array_column($older, 'id'));
    }

    public function test_index_hides_messages_before_my_last_deleted_at(): void
    {
        $group = $this->makeGroup([$this->me]);
        $this->makeMessage($group, $this->me, '<p>old</p>', ['created_at' => now()->subDay()]);
        $new = $this->makeMessage($group, $this->me, '<p>new</p>');
        GroupsUsersConnection::where('group_id', $group->id)->update(['last_deleted_at' => now()->subHour()]);

        $this->getJson("/api/groups/{$group->id}/messages")
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $new->id);
    }

    public function test_index_sanitizes_legacy_html(): void
    {
        $group = $this->makeGroup([$this->me]);
        $this->makeMessage($group, $this->me, '<p onclick="x()">hi<script>alert(1)</script></p>');

        $this->getJson("/api/groups/{$group->id}/messages")->assertJsonPath('0.html', '<p>hi</p>');
    }

    public function test_index_requires_membership(): void
    {
        $group = $this->makeGroup([User::factory()->create()]);

        $this->getJson("/api/groups/{$group->id}/messages")->assertNotFound();
    }

    // ── store ────────────────────────────────────────────────────────────────

    public function test_store_sends_escaped_text_with_line_breaks(): void
    {
        $group = $this->makeGroup([$this->me, User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/messages", ['text' => "a < b\nnew line\n\nnext <script>"])
            ->assertCreated()
            ->assertJsonPath('html', '<p>a &lt; b<br>new line</p><p>next &lt;script&gt;</p>')
            ->assertJsonPath('is_own', true)
            ->assertJsonPath('author.id', $this->me->id);

        $this->assertDatabaseHas('messages', ['group_id' => $group->id, 'user_id' => $this->me->id]);
    }

    public function test_store_can_reply_to_a_message_in_the_same_group(): void
    {
        $friend = User::factory()->create(['name' => 'Leon']);
        $group = $this->makeGroup([$this->me, $friend]);
        $original = $this->makeMessage($group, $friend, '<p>Gyere call</p>');

        $this->postJson("/api/groups/{$group->id}/messages", ['text' => 'ok', 'reply_to_id' => $original->id])
            ->assertCreated()
            ->assertJsonPath('reply_to.id', $original->id)
            ->assertJsonPath('reply_to.author_name', 'Leon')
            ->assertJsonPath('reply_to.text', 'Gyere call');
    }

    public function test_store_rejects_reply_to_message_from_another_group(): void
    {
        $group = $this->makeGroup([$this->me]);
        $other = $this->makeGroup([$this->me], name: 'Other');
        $foreign = $this->makeMessage($other, $this->me);

        $this->postJson("/api/groups/{$group->id}/messages", ['text' => 'x', 'reply_to_id' => $foreign->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors('reply_to_id');
    }

    public function test_store_rejects_blank_and_too_long_text(): void
    {
        $group = $this->makeGroup([$this->me]);

        $this->postJson("/api/groups/{$group->id}/messages", ['text' => "  \n "])
            ->assertStatus(422)->assertJsonValidationErrors('text');
        $this->postJson("/api/groups/{$group->id}/messages", ['text' => str_repeat('x', 4001)])
            ->assertStatus(422)->assertJsonValidationErrors('text');
    }

    public function test_store_requires_membership(): void
    {
        $group = $this->makeGroup([User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/messages", ['text' => 'x'])->assertNotFound();
        $this->assertDatabaseCount('messages', 0);
    }

    // ── show / update / destroy ──────────────────────────────────────────────

    public function test_show_returns_message_to_members_only(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me);
        $foreign = $this->makeMessage($this->makeGroup([User::factory()->create()]), User::factory()->create());

        $this->getJson("/api/messages/{$message->id}")->assertOk()->assertJsonPath('id', $message->id);
        $this->getJson("/api/messages/{$foreign->id}")->assertNotFound();
        $this->getJson('/api/messages/999')->assertNotFound();
    }

    public function test_update_edits_own_message(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me, '<p>old</p>', ['created_at' => now()->subMinute(), 'updated_at' => now()->subMinute()]);

        $this->patchJson("/api/messages/{$message->id}", ['text' => 'new'])
            ->assertOk()
            ->assertJsonPath('html', '<p>new</p>')
            ->assertJsonPath('edited', true);
    }

    public function test_update_forbids_editing_others_messages(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $message = $this->makeMessage($group, $friend);

        $this->patchJson("/api/messages/{$message->id}", ['text' => 'hacked'])->assertForbidden();
        $this->assertDatabaseHas('messages', ['id' => $message->id, 'message' => '<p>Hi</p>']);
    }

    public function test_update_forbids_editing_system_messages(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me, '', ['type' => 2]);

        $this->patchJson("/api/messages/{$message->id}", ['text' => 'x'])->assertForbidden();
    }

    public function test_destroy_deletes_own_message(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me);

        $this->deleteJson("/api/messages/{$message->id}")->assertNoContent();
        $this->assertDatabaseMissing('messages', ['id' => $message->id]);
    }

    public function test_destroy_forbids_deleting_others_messages(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $message = $this->makeMessage($group, $friend);

        $this->deleteJson("/api/messages/{$message->id}")->assertForbidden();
        $this->assertDatabaseHas('messages', ['id' => $message->id]);
    }

    // ── realtime events ──────────────────────────────────────────────────────

    public function test_send_edit_delete_broadcast_slim_events_to_members(): void
    {
        Event::fake([PrivateWebsocket::class]);
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);

        $id = $this->postJson("/api/groups/{$group->id}/messages", ['text' => 'hi'])->json('id');
        $this->patchJson("/api/messages/{$id}", ['text' => 'edited']);
        $this->deleteJson("/api/messages/{$id}");

        $events = Event::dispatched(PrivateWebsocket::class)
            ->map(fn ($dispatch) => $dispatch[0]);

        $this->assertSame(
            ['message.new', 'message.new', 'message.edited', 'message.edited', 'message.deleted', 'message.deleted'],
            $events->map->type()->all()
        );
        $events->each(fn ($event) => $this->assertSame(['id' => $id, 'group_id' => $group->id], array_intersect_key($event->data(), ['id' => 0, 'group_id' => 0])));

        $json = json_encode($events->map->broadcastWith()->all());
        $this->assertStringNotContainsString($this->me->email, $json);
        $this->assertStringNotContainsString($friend->email, $json);
    }

    public function test_typing_event_carries_only_id_and_name(): void
    {
        Event::fake([PrivateWebsocket::class]);
        $group = $this->makeGroup([$this->me, User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/typing")->assertNoContent();

        Event::assertDispatched(
            PrivateWebsocket::class,
            fn ($event) => $event->type() === 'message.typing'
                && $event->data() === ['group_id' => $group->id, 'user_id' => $this->me->id, 'user_name' => 'Santy']
        );
    }
}
