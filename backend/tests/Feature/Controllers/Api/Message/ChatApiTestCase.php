<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * Shared fixtures for the chat /api tests.
 */
abstract class ChatApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected User $me;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        $this->me = User::factory()->create(['name' => 'Santy', 'title' => 'Lowcost Dev']);
        $this->actingAs($this->me, 'sanctum');
    }

    protected function makeGroup(array $members, int $type = 2, string $name = 'Storage'): Group
    {
        $group = Group::create(['creator_id' => $members[0]->id, 'type' => $type, 'name' => $name]);

        foreach ($members as $member) {
            GroupsUsersConnection::create(['group_id' => $group->id, 'user_id' => $member->id, 'joined_at' => now()]);
        }

        return $group;
    }

    protected function makeMessage(Group $group, User $author, string $html = '<p>Hi</p>', array $overrides = []): Message
    {
        return Message::create(array_merge([
            'group_id' => $group->id,
            'user_id' => $author->id,
            'type' => 1,
            'message' => $html,
        ], $overrides));
    }
}
