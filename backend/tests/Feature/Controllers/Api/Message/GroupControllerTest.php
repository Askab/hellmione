<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Models\File;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Models\Nameplate;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;

class GroupControllerTest extends ChatApiTestCase
{
    public function test_index_lists_only_my_groups(): void
    {
        $friend = User::factory()->create();
        $mine = $this->makeGroup([$this->me, $friend], name: 'Mine');
        $this->makeGroup([$friend], name: 'Not mine');

        $this->getJson('/api/groups')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $mine->id)
            ->assertJsonPath('0.type', 'group')
            ->assertJsonPath('0.name', 'Mine')
            ->assertJsonPath('0.member_count', 2);
    }

    public function test_index_shows_conversation_as_the_other_user(): void
    {
        $leon = User::factory()->create(['name' => 'Leon', 'html_name' => '<b>Leon</b>', 'title' => 'DSO Agent']);
        $conversation = $this->makeGroup([$this->me, $leon], type: 1, name: 'ignored');

        $this->getJson('/api/groups')
            ->assertOk()
            ->assertJsonPath('0.id', $conversation->id)
            ->assertJsonPath('0.type', 'conversation')
            ->assertJsonPath('0.name', 'Leon')
            ->assertJsonPath('0.name_html', '<b>Leon</b>')
            ->assertJsonPath('0.title', 'DSO Agent')
            ->assertJsonPath('0.other_user_id', $leon->id)
            ->assertJsonPath('0.nameplate_url', null);
    }

    public function test_index_shows_the_other_users_nameplate_on_conversations_only(): void
    {
        $leon = User::factory()->create(['name' => 'Leon']);
        $conversation = $this->makeGroup([$this->me, $leon], type: 1);
        $group = $this->makeGroup([$this->me, $leon], name: 'Squad');
        Nameplate::create(['user_id' => $leon->id, 'file_id' => 30]);
        Nameplate::create(['user_id' => $this->me->id, 'file_id' => 31]);

        $groups = collect($this->getJson('/api/groups')->assertOk()->json())->keyBy('id');

        $this->assertSame('/api/files/30', $groups[$conversation->id]['nameplate_url']);
        $this->assertNull($groups[$group->id]['nameplate_url']);
    }

    public function test_index_includes_last_message_and_unread_count(): void
    {
        $friend = User::factory()->create(['name' => 'Leon']);
        $group = $this->makeGroup([$this->me, $friend]);
        $this->makeMessage($group, $friend, '<p>Wassup &amp; hi</p>');

        $this->getJson('/api/groups')
            ->assertOk()
            ->assertJsonPath('0.unread_count', 1)
            ->assertJsonPath('0.last_message.author_name', 'Leon')
            ->assertJsonPath('0.last_message.text', 'Wassup & hi');
    }

    public function test_index_sanitizes_unsafe_group_names(): void
    {
        $this->makeGroup([$this->me], name: '<img src=x onerror=alert(1)>Hack');

        $this->getJson('/api/groups')
            ->assertOk()
            ->assertJsonPath('0.name_html', '&lt;img src=x onerror=alert(1)&gt;Hack');
    }

    public function test_show_returns_members_without_emails(): void
    {
        $friend = User::factory()->create(['name' => 'Leon']);
        Nameplate::create(['user_id' => $friend->id, 'file_id' => 30]);
        $group = $this->makeGroup([$this->me, $friend]);

        $response = $this->getJson("/api/groups/{$group->id}")
            ->assertOk()
            ->assertJsonPath('id', $group->id)
            ->assertJsonCount(2, 'members');

        $leon = collect($response->json('members'))->firstWhere('id', $friend->id);
        $this->assertSame('/api/files/30', $leon['nameplate_url']);
        $this->assertArrayNotHasKey('email', $leon);
    }

    public function test_show_returns_when_i_last_read_the_group(): void
    {
        $group = $this->makeGroup([$this->me, User::factory()->create()]);
        GroupsUsersConnection::where('group_id', $group->id)->where('user_id', $this->me->id)
            ->update(['last_read_at' => '2026-03-01 10:00:00']);

        $this->getJson("/api/groups/{$group->id}")
            ->assertOk()
            ->assertJsonPath('last_read_at', Carbon::parse('2026-03-01 10:00:00')->toIso8601String());
    }

    public function test_show_returns_404_for_group_i_am_not_in(): void
    {
        $group = $this->makeGroup([User::factory()->create()]);

        $this->getJson("/api/groups/{$group->id}")->assertNotFound();
    }

    public function test_mark_read_resets_unread_count(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $this->makeMessage($group, $friend, '<p>x</p>', ['created_at' => now()->subMinute()]);

        $this->postJson("/api/groups/{$group->id}/read")->assertNoContent();

        $this->getJson('/api/groups')->assertJsonPath('0.unread_count', 0);
    }

    public function test_mark_read_and_typing_require_membership(): void
    {
        $group = $this->makeGroup([User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/read")->assertNotFound();
        $this->postJson("/api/groups/{$group->id}/typing")->assertNotFound();
    }

    public function test_typing_is_accepted_for_members(): void
    {
        $group = $this->makeGroup([$this->me, User::factory()->create()]);

        $this->postJson("/api/groups/{$group->id}/typing")->assertNoContent();
    }

    public function test_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/groups')->assertUnauthorized();
    }

    // ── performance / latest message ─────────────────────────────────────────

    private function countQueriesAndMessages(callable $request): array
    {
        $queries = 0;
        $messages = 0;
        DB::listen(function () use (&$queries) {
            $queries++;
        });
        Event::listen('eloquent.retrieved: '.Message::class, function () use (&$messages) {
            $messages++;
        });

        $request();

        return [$queries, $messages];
    }

    private function seedGroups(int $count, int $messagesEach): void
    {
        for ($i = 0; $i < $count; $i++) {
            $friend = User::factory()->create();
            $group = $this->makeGroup([$this->me, $friend], type: $i % 2 ? 1 : 2, name: "Group {$i}");
            for ($m = 0; $m < $messagesEach; $m++) {
                $this->makeMessage($group, $friend, "<p>{$m}</p>");
            }
        }
    }

    public function test_index_query_count_does_not_grow_with_groups(): void
    {
        $this->seedGroups(2, 3);
        [$few] = $this->countQueriesAndMessages(fn () => $this->getJson('/api/groups')->assertOk());

        $this->seedGroups(6, 3);
        [$many] = $this->countQueriesAndMessages(fn () => $this->getJson('/api/groups')->assertJsonCount(8));

        $this->assertSame($few, $many);
    }

    public function test_index_loads_only_the_latest_message_per_group(): void
    {
        $this->seedGroups(3, 20);

        [, $messages] = $this->countQueriesAndMessages(fn () => $this->getJson('/api/groups')->assertOk());

        $this->assertSame(3, $messages);
    }

    public function test_index_latest_message_is_the_newest_one(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $this->makeMessage($group, $friend, '<p>old</p>');
        $newest = $this->makeMessage($group, $friend, '<p>newest</p>');

        $this->getJson('/api/groups')
            ->assertJsonPath('0.last_message.id', $newest->id)
            ->assertJsonPath('0.last_message.text', 'newest');
    }

    public function test_index_latest_message_ignores_history_i_deleted(): void
    {
        $friend = User::factory()->create();
        $group = $this->makeGroup([$this->me, $friend]);
        $this->makeMessage($group, $friend, '<p>before delete</p>', ['created_at' => now()->subDay()]);
        GroupsUsersConnection::where('group_id', $group->id)
            ->where('user_id', $this->me->id)
            ->update(['last_deleted_at' => now()->subHour()]);

        $this->getJson('/api/groups')->assertJsonPath('0.last_message', null);

        // The other member still sees it
        $this->actingAs($friend, 'sanctum');
        $this->getJson('/api/groups')->assertJsonPath('0.last_message.text', 'before delete');
    }

    public function test_index_lists_pinned_groups_first_then_by_last_message(): void
    {
        $friend = User::factory()->create();
        $quiet = $this->makeGroup([$this->me, $friend], name: 'Quiet');
        $busy = $this->makeGroup([$this->me, $friend], name: 'Busy');
        $pinned = $this->makeGroup([$this->me, $friend], name: 'Pinned');
        $this->makeMessage($quiet, $friend, '<p>a</p>', ['created_at' => now()->subDays(2)]);
        $this->makeMessage($busy, $friend, '<p>b</p>', ['created_at' => now()]);
        $this->makeMessage($pinned, $friend, '<p>c</p>', ['created_at' => now()->subDays(5)]);
        GroupsUsersConnection::where('group_id', $pinned->id)
            ->where('user_id', $this->me->id)
            ->update(['pinned_at' => now()]);

        $this->assertSame(
            ['Pinned', 'Busy', 'Quiet'],
            array_column($this->getJson('/api/groups')->json(), 'name')
        );
    }

    public function test_index_previews_a_message_with_only_attachments(): void
    {
        $group = $this->makeGroup([$this->me]);
        $message = $this->makeMessage($group, $this->me, '');
        foreach ([1, 2] as $n) {
            $file = File::create(['uploader_id' => $this->me->id, 'name' => "f{$n}.png", 'ext' => 'png', 'size' => 1, 'is_attachment' => true]);
            MessagesFilesConnection::create(['message_id' => $message->id, 'file_id' => $file->id]);
        }

        $this->getJson('/api/groups')->assertOk()->assertJsonPath('0.last_message.text', '📎 2 attachments');
    }
}
