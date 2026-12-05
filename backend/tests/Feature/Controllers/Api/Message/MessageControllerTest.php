<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Events\PrivateWebsocket;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagePinnedItem;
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

    public function test_store_saves_sanitized_formatted_html(): void
    {
        $group = $this->makeGroup([$this->me, User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/messages", [
            'html' => '<b>bold</b> a &lt; b<br><span style="color: #ff0000; font-size: 40px; font-family: Harry P">x</span><script>alert(1)</script>',
        ])
            ->assertCreated()
            ->assertJsonPath('html', "<p><b>bold</b> a &lt; b<br><span style=\"color: #ff0000; font-family: 'Harry P'\">x</span></p>")
            ->assertJsonPath('is_own', true)
            ->assertJsonPath('author.id', $this->me->id);

        $this->assertDatabaseHas('messages', ['group_id' => $group->id, 'user_id' => $this->me->id]);
    }

    public function test_store_links_urls(): void
    {
        $group = $this->makeGroup([$this->me]);

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'look https://youtu.be/x'])
            ->assertCreated()
            ->assertJsonPath('html', '<p>look <a rel="noopener noreferrer nofollow" href="https://youtu.be/x" target="_blank">https://youtu.be/x</a></p>');

        // Stored with rel before href, the format the link preview crawler matches
        $this->assertStringContainsString('<a rel="noopener noreferrer nofollow" href="https://youtu.be/x"', Message::first()->message);
    }

    public function test_store_can_reply_to_a_message_in_the_same_group(): void
    {
        $friend = User::factory()->create(['name' => 'Leon']);
        $group = $this->makeGroup([$this->me, $friend]);
        $original = $this->makeMessage($group, $friend, '<p>Gyere call</p>');

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'ok', 'reply_to_id' => $original->id])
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

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'x', 'reply_to_id' => $foreign->id])
            ->assertStatus(422)
            ->assertJsonValidationErrors('reply_to_id');
    }

    public function test_store_rejects_blank_and_too_long_text(): void
    {
        $group = $this->makeGroup([$this->me]);

        foreach (['', '  ', '<b> </b><br>', '<img src="/api/files/1">'] as $blank) {
            $this->postJson("/api/groups/{$group->id}/messages", ['html' => $blank])
                ->assertStatus(422)->assertJsonValidationErrors('html');
        }

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => str_repeat('x', 4001)])
            ->assertStatus(422)->assertJsonValidationErrors('html');

        // Formatting markup does not count towards the 4000 characters
        $this->postJson("/api/groups/{$group->id}/messages", ['html' => '<b>'.str_repeat('x', 4000).'</b>'])
            ->assertCreated();
    }

    public function test_store_requires_membership(): void
    {
        $group = $this->makeGroup([User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'x'])->assertNotFound();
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

        $this->patchJson("/api/messages/{$message->id}", ['html' => '<i>new</i>'])
            ->assertOk()
            ->assertJsonPath('html', '<p><i>new</i></p>')
            ->assertJsonPath('edited', true);
    }

    public function test_update_forbids_editing_others_messages(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $message = $this->makeMessage($group, $friend);

        $this->patchJson("/api/messages/{$message->id}", ['html' => 'hacked'])->assertForbidden();
        $this->assertDatabaseHas('messages', ['id' => $message->id, 'message' => '<p>Hi</p>']);
    }

    public function test_update_forbids_editing_system_messages(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me, '', ['type' => 2]);

        $this->patchJson("/api/messages/{$message->id}", ['html' => 'x'])->assertForbidden();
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

        $id = $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'hi'])->json('id');
        $this->patchJson("/api/messages/{$id}", ['html' => 'edited']);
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

    public function test_store_accepts_a_message_of_only_custom_emoticons(): void
    {
        $group = $this->makeGroup([$this->me]);

        $this->postJson("/api/groups/{$group->id}/messages", [
            'html' => '<img src="/api/files/3" alt=":trollface:" class="custom-emoticon">',
        ])
            ->assertCreated()
            ->assertJsonPath('html', '<p><img src="/api/files/3" alt=":trollface:" class="custom-emoticon"></p>');

        // Previews show the emoticon's name
        $this->getJson('/api/groups')->assertJsonPath('0.last_message.text', ':trollface:');
    }

    public function test_store_rejects_a_message_of_only_foreign_images(): void
    {
        $group = $this->makeGroup([$this->me]);

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => '<img src="https://x.test/a.png">'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('html');
    }

    // ── pin ──────────────────────────────────────────────────────────────────

    public function test_pin_and_unpin_for_the_whole_group(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $message = $this->makeMessage($group, $friend);

        $this->putJson("/api/messages/{$message->id}/pin", ['pinned' => true])->assertOk()->assertJsonPath('pinned', true);
        $this->putJson("/api/messages/{$message->id}/pin", ['pinned' => true])->assertOk();
        $this->assertSame(1, MessagePinnedItem::where('message_id', $message->id)->count());

        // Another member sees it pinned and can unpin it
        $this->actingAs($friend, 'sanctum');
        $this->getJson("/api/groups/{$group->id}/messages")->assertJsonPath('0.pinned', true);
        $this->putJson("/api/messages/{$message->id}/pin", ['pinned' => false])->assertOk()->assertJsonPath('pinned', false);
        $this->assertSame(0, MessagePinnedItem::where('message_id', $message->id)->count());
    }

    public function test_pin_notifies_members(): void
    {
        Event::fake([PrivateWebsocket::class]);
        $group = $this->makeGroup([$this->me, User::factory()->create()]);
        $message = $this->makeMessage($group, $this->me);

        $this->putJson("/api/messages/{$message->id}/pin", ['pinned' => true])->assertOk();

        Event::assertDispatched(
            PrivateWebsocket::class,
            fn ($event) => $event->type() === 'message.pinned'
                && $event->data() === ['id' => $message->id, 'group_id' => $group->id, 'pinned' => true]
        );
    }

    public function test_pin_requires_membership_a_normal_message_and_a_boolean(): void
    {
        $foreign = $this->makeMessage($this->makeGroup([User::factory()->create()]), User::factory()->create());
        $group = $this->makeGroup([$this->me], name: 'Mine');
        $system = $this->makeMessage($group, $this->me, '', ['type' => 3]);
        $normal = $this->makeMessage($group, $this->me);

        $this->putJson("/api/messages/{$foreign->id}/pin", ['pinned' => true])->assertNotFound();
        $this->putJson("/api/messages/{$system->id}/pin", ['pinned' => true])->assertStatus(422);
        $this->putJson("/api/messages/{$normal->id}/pin", [])->assertStatus(422)->assertJsonValidationErrors('pinned');
    }
}
