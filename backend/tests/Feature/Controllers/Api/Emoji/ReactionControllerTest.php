<?php

namespace Tests\Feature\Controllers\Api\Emoji;

use App\Events\PrivateWebsocket;
use App\Models\CustomEmoji;
use App\Models\MessageReaction;
use App\Models\User;
use Illuminate\Support\Facades\Event;
use Tests\Feature\Controllers\Api\Message\ChatApiTestCase;

class ReactionControllerTest extends ChatApiTestCase
{
    public function test_toggle_adds_and_removes_my_reaction(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me);

        $this->postJson("/api/messages/{$message->id}/reactions", ['emoji' => '👍'])
            ->assertOk()
            ->assertJsonPath('reactions.0.emoji', '👍')
            ->assertJsonPath('reactions.0.count', 1)
            ->assertJsonPath('reactions.0.me', true)
            ->assertJsonPath('reactions.0.users.0', 'Santy');

        $this->postJson("/api/messages/{$message->id}/reactions", ['emoji' => '👍'])
            ->assertOk()
            ->assertJsonPath('reactions', []);
    }

    public function test_reactions_are_grouped_in_first_reaction_order(): void
    {
        $friend = User::factory()->create(['name' => 'Leon']);
        $group = $this->makeGroup([$this->me, $friend]);
        $message = $this->makeMessage($group, $friend);
        MessageReaction::create(['message_id' => $message->id, 'user_id' => $friend->id, 'emoji' => '😂']);
        MessageReaction::create(['message_id' => $message->id, 'user_id' => $friend->id, 'emoji' => '❤️']);
        MessageReaction::create(['message_id' => $message->id, 'user_id' => $this->me->id, 'emoji' => '😂']);

        $this->getJson("/api/groups/{$group->id}/messages")
            ->assertJsonPath('0.reactions.0.emoji', '😂')
            ->assertJsonPath('0.reactions.0.count', 2)
            ->assertJsonPath('0.reactions.0.me', true)
            ->assertJsonPath('0.reactions.1.emoji', '❤️')
            ->assertJsonPath('0.reactions.1.me', false);
    }

    public function test_accepts_custom_emoticons_and_complex_emoji(): void
    {
        CustomEmoji::create(['name' => 'trollface', 'file_id' => 2]);
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me);

        foreach ([':trollface:', '👍🏽', '🇭🇺', '1️⃣', '👨‍👩‍👧', '🧑🏻‍❤️‍💋‍🧑🏼'] as $emoji) {
            $this->postJson("/api/messages/{$message->id}/reactions", ['emoji' => $emoji])->assertOk();
        }

        $this->assertSame(6, MessageReaction::where('message_id', $message->id)->count());
    }

    public function test_rejects_text_unknown_custom_emoticons_and_markup(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me);

        foreach (['abc', '1', ':nope:', '<b>x</b>', '', '👍abc'] as $emoji) {
            $this->postJson("/api/messages/{$message->id}/reactions", ['emoji' => $emoji])
                ->assertStatus(422)
                ->assertJsonValidationErrors('emoji');
        }
    }

    public function test_requires_membership_and_a_normal_message(): void
    {
        $foreign = $this->makeMessage($this->makeGroup([User::factory()->create()]), User::factory()->create());
        $system = $this->makeMessage($this->makeGroup([$this->me], name: 'Mine'), $this->me, '', ['type' => 2]);

        $this->postJson("/api/messages/{$foreign->id}/reactions", ['emoji' => '👍'])->assertNotFound();
        $this->postJson("/api/messages/{$system->id}/reactions", ['emoji' => '👍'])->assertStatus(422);
        $this->postJson('/api/messages/999/reactions', ['emoji' => '👍'])->assertNotFound();
    }

    public function test_notifies_members_with_a_slim_event(): void
    {
        Event::fake([PrivateWebsocket::class]);
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $message = $this->makeMessage($group, $friend);

        $this->postJson("/api/messages/{$message->id}/reactions", ['emoji' => '❤️'])->assertOk();

        Event::assertDispatched(PrivateWebsocket::class, 2);
        Event::assertDispatched(PrivateWebsocket::class, fn ($event) => $event->type() === 'reaction.toggle'
            && $event->data() === [
                'message_id' => $message->id,
                'group_id' => $group->id,
                'user_id' => $this->me->id,
                'emoji' => '❤️',
                'status' => 'added',
            ]);
    }

    public function test_frequent_returns_my_most_used_emoji(): void
    {
        $group = $this->makeGroup([$this->me]);
        $other = User::factory()->create();
        foreach (['😂', '😂', '😂', '👍', '👍', '🔥', '❤️', '🤔'] as $index => $emoji) {
            $message = $this->makeMessage($group, $this->me, "<p>{$index}</p>");
            MessageReaction::create(['message_id' => $message->id, 'user_id' => $this->me->id, 'emoji' => $emoji]);
        }
        MessageReaction::create(['message_id' => $message->id, 'user_id' => $other->id, 'emoji' => '💀']);

        $emojis = $this->getJson('/api/reactions/frequent')->assertOk()->json('emojis');

        $this->assertCount(4, $emojis);
        $this->assertSame(['😂', '👍'], array_slice($emojis, 0, 2));
        $this->assertNotContains('💀', $emojis);
    }
}
