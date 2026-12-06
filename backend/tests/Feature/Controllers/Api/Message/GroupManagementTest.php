<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Events\PrivateWebsocket;
use App\Models\File;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\User;
use App\Models\UsersUsersConnection;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;

class GroupManagementTest extends ChatApiTestCase
{
    private User $leon;

    private User $ada;

    protected function setUp(): void
    {
        parent::setUp();
        Event::fake([PrivateWebsocket::class]);
        $this->leon = User::factory()->create(['name' => 'Leon']);
        $this->ada = User::factory()->create(['name' => 'Ada']);
        $this->befriend($this->me, $this->leon);
        $this->befriend($this->me, $this->ada);
    }

    private function befriend(User $a, User $b): void
    {
        UsersUsersConnection::create(['requester_id' => $a->id, 'receiver_id' => $b->id, 'is_accepted' => true]);
    }

    private function myGroup(array $members = []): Group
    {
        $id = $this->postJson('/api/groups', ['name' => 'Squad', 'user_ids' => array_map(fn ($user) => $user->id, $members)])->assertCreated()->json('id');

        return Group::find($id);
    }

    private function eventsFor(User $user, string $type): int
    {
        return Event::dispatched(PrivateWebsocket::class, fn ($event) => $event->type() === $type
            && $event->broadcastOn()->name === 'private-websocket.user.'.$user->id)->count();
    }

    private function systemMessages(Group $group): array
    {
        return Message::where('group_id', $group->id)->orderBy('id')->get(['type', 'user_id'])
            ->map(fn ($message) => [(int) $message->type, (int) $message->user_id])->all();
    }

    public function test_creates_a_group_with_friends_and_me_as_owner(): void
    {
        $response = $this->postJson('/api/groups', ['name' => 'Raccoon City', 'title' => 'S.T.A.R.S.', 'user_ids' => [$this->leon->id, $this->me->id]]);

        $group = Group::find($response->assertCreated()->json('id'));
        $this->assertSame(2, (int) $group->type);
        $this->assertSame($this->me->id, (int) $group->creator_id);
        $this->assertEqualsCanonicalizing([$this->me->id, $this->leon->id], GroupsUsersConnection::where('group_id', $group->id)->pluck('user_id')->all());
        $this->assertSame(1, $this->eventsFor($this->leon, 'group.updated'));

        $this->getJson("/api/groups/{$group->id}")
            ->assertOk()
            ->assertJsonPath('name', 'Raccoon City')
            ->assertJsonPath('title', 'S.T.A.R.S.')
            ->assertJsonPath('owner_id', $this->me->id)
            ->assertJsonCount(2, 'members');
    }

    public function test_only_friends_can_be_invited_and_the_size_is_limited(): void
    {
        $stranger = User::factory()->create();

        $this->postJson('/api/groups', ['name' => 'X', 'user_ids' => [$stranger->id]])
            ->assertStatus(422)->assertJsonPath('errors.user_ids.0', 'You can only add your friends.');
        $this->postJson('/api/groups', ['name' => ''])->assertStatus(422)->assertJsonValidationErrors('name');

        $group = $this->myGroup();
        $friends = User::factory()->count(50)->create()->each(fn ($user) => $this->befriend($this->me, $user));
        $this->postJson("/api/groups/{$group->id}/members", ['user_ids' => $friends->pluck('id')->all()])
            ->assertStatus(422)->assertJsonPath('errors.user_ids.0', 'A group can have at most 50 members.');
    }

    public function test_any_member_invites_their_friends_with_a_joined_message(): void
    {
        $group = $this->myGroup([$this->leon]);
        $this->befriend($this->leon, $friendOfLeon = User::factory()->create());
        $this->actingAs($this->leon, 'sanctum');

        $this->postJson("/api/groups/{$group->id}/members", ['user_ids' => [$friendOfLeon->id, $this->me->id]])
            ->assertOk()
            ->assertExactJson(['added' => [$friendOfLeon->id]]);

        $this->assertSame([[2, $friendOfLeon->id]], $this->systemMessages($group));
        $this->assertSame(1, $this->eventsFor($friendOfLeon, 'group.updated'));
    }

    public function test_only_the_owner_edits_and_removes_members(): void
    {
        $group = $this->myGroup([$this->leon, $this->ada]);

        $this->actingAs($this->leon, 'sanctum');
        $this->patchJson("/api/groups/{$group->id}", ['name' => 'Mine now'])->assertForbidden();
        $this->deleteJson("/api/groups/{$group->id}/members/{$this->ada->id}")->assertForbidden();

        $this->actingAs($this->me, 'sanctum');
        $this->patchJson("/api/groups/{$group->id}", ['name' => 'Renamed', 'title' => null])->assertNoContent();
        $this->assertSame('Renamed', $group->fresh()->name);

        $this->deleteJson("/api/groups/{$group->id}/members/{$this->ada->id}")->assertNoContent();
        $this->assertDatabaseMissing('groups_users_connections', ['group_id' => $group->id, 'user_id' => $this->ada->id]);
        $this->assertSame([[4, $this->ada->id]], $this->systemMessages($group));
        $this->assertSame(1, $this->eventsFor($this->ada, 'group.removed'));

        $this->deleteJson("/api/groups/{$group->id}/members/{$this->me->id}")->assertStatus(422);
        $this->deleteJson("/api/groups/{$group->id}/members/{$this->ada->id}")->assertNotFound();
    }

    public function test_leaving_writes_one_message_and_passes_ownership_to_the_earliest_member(): void
    {
        $group = $this->myGroup([$this->leon]);
        GroupsUsersConnection::where('group_id', $group->id)->where('user_id', $this->leon->id)->update(['joined_at' => now()->subYear()]);
        $this->befriend($this->me, $late = User::factory()->create());
        $this->postJson("/api/groups/{$group->id}/members", ['user_ids' => [$late->id]]);

        $this->postJson("/api/groups/{$group->id}/leave")->assertNoContent();

        $this->assertSame($this->leon->id, (int) $group->fresh()->creator_id);
        $this->assertSame([[2, $late->id], [3, $this->me->id]], $this->systemMessages($group));
        $this->assertSame(1, $this->eventsFor($this->me, 'group.removed'));
        $this->getJson("/api/groups/{$group->id}")->assertNotFound();
    }

    public function test_private_conversations_have_no_member_management(): void
    {
        $conversation = $this->makeGroup([$this->me, $this->leon], type: 1);

        $this->postJson("/api/groups/{$conversation->id}/leave")->assertStatus(422);
        $this->postJson("/api/groups/{$conversation->id}/members", ['user_ids' => [$this->ada->id]])->assertStatus(422);
        $this->patchJson("/api/groups/{$conversation->id}", ['name' => 'x'])->assertStatus(422);
    }

    public function test_sets_and_removes_the_group_picture(): void
    {
        // Before the first request: the service is a singleton
        $file = File::create(['uploader_id' => $this->me->id, 'name' => 'g.png', 'ext' => 'png', 'size' => 1]);
        $this->mock(IFileService::class)->shouldReceive('upload')->once()->andReturn($file);
        $group = $this->myGroup();

        $this->post("/api/groups/{$group->id}/picture", ['image' => UploadedFile::fake()->create('g.png', 10, 'image/png')], ['Accept' => 'application/json'])->assertNoContent();
        $this->getJson("/api/groups/{$group->id}")->assertJsonPath('avatar_url', "/api/files/{$file->id}");

        $this->deleteJson("/api/groups/{$group->id}/picture")->assertNoContent();
        $this->getJson("/api/groups/{$group->id}")->assertJsonPath('avatar_url', null);

        $this->post("/api/groups/{$group->id}/picture", ['image' => UploadedFile::fake()->create('g.exe', 10)], ['Accept' => 'application/json'])->assertStatus(422);
    }

    public function test_my_own_settings_mute_pin_and_clear(): void
    {
        $group = $this->myGroup([$this->leon]);
        $this->makeMessage($group, $this->leon, '<p>old</p>', ['created_at' => now()->subMinute()]);

        $this->putJson("/api/groups/{$group->id}/mute", ['minutes' => 60])->assertNoContent();
        $this->getJson('/api/groups')->assertJsonPath('0.muted', true);
        $this->assertNotNull($this->getJson('/api/groups')->json('0.muted_until'));

        $this->putJson("/api/groups/{$group->id}/mute", ['minutes' => null])->assertNoContent();
        $this->assertStringStartsWith('2999', $this->getJson('/api/groups')->json('0.muted_until'));
        $this->putJson("/api/groups/{$group->id}/mute", ['minutes' => 0])->assertNoContent();
        $this->getJson('/api/groups')->assertJsonPath('0.muted', false);
        $this->putJson("/api/groups/{$group->id}/mute", ['minutes' => 7])->assertStatus(422);

        $this->putJson("/api/groups/{$group->id}/pin", ['pinned' => true])->assertNoContent();
        $this->getJson('/api/groups')->assertJsonPath('0.pinned', true);

        $this->postJson("/api/groups/{$group->id}/clear")->assertNoContent();
        $this->getJson("/api/groups/{$group->id}/messages")->assertExactJson([]);
        // Leon still sees it
        $this->actingAs($this->leon, 'sanctum');
        $this->getJson("/api/groups/{$group->id}/messages")->assertJsonCount(1);
    }

    public function test_non_members_get_404(): void
    {
        $group = $this->myGroup();
        $this->actingAs($this->leon, 'sanctum');

        foreach ([
            fn () => $this->postJson("/api/groups/{$group->id}/members", ['user_ids' => [$this->me->id]]),
            fn () => $this->putJson("/api/groups/{$group->id}/mute", ['minutes' => 15]),
            fn () => $this->postJson("/api/groups/{$group->id}/leave"),
            fn () => $this->postJson("/api/groups/{$group->id}/clear"),
        ] as $call) {
            $call()->assertNotFound();
        }
    }
}
