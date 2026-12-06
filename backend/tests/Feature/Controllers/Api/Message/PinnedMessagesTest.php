<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\MessagePinnedItem;
use App\Models\User;

class PinnedMessagesTest extends ChatApiTestCase
{
    private User $leon;

    private Group $group;

    protected function setUp(): void
    {
        parent::setUp();
        $this->leon = User::factory()->create(['name' => 'Leon']);
        $this->group = $this->makeGroup([$this->me, $this->leon]);
    }

    private function pin(int $messageId, User $by, string $at): void
    {
        MessagePinnedItem::forceCreate(['message_id' => $messageId, 'group_id' => $this->group->id, 'user_id' => $by->id, 'created_at' => $at, 'updated_at' => $at]);
    }

    public function test_lists_pins_latest_first_with_who_pinned_them_and_when(): void
    {
        $first = $this->makeMessage($this->group, $this->leon, '<p>first pinned</p>');
        $second = $this->makeMessage($this->group, $this->me, '<p>second pinned</p>');
        $this->makeMessage($this->group, $this->me, '<p>not pinned</p>');
        $this->pin($first->id, $this->me, '2026-12-01 10:00:00');
        $this->pin($second->id, $this->leon, '2026-12-05 10:00:00');

        $this->getJson("/api/groups/{$this->group->id}/pins")
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.id', $second->id)
            ->assertJsonPath('0.html', '<p>second pinned</p>')
            ->assertJsonPath('0.pinned', true)
            ->assertJsonPath('0.pinned_by', ['id' => $this->leon->id, 'name' => 'Leon'])
            ->assertJsonPath('0.pinned_at', '2026-12-05T10:00:00+00:00')
            ->assertJsonPath('1.id', $first->id)
            ->assertJsonPath('1.author.name', 'Leon')
            ->assertJsonPath('1.pinned_by.name', 'Santy');
    }

    public function test_a_message_pinned_twice_in_old_data_is_listed_once(): void
    {
        $message = $this->makeMessage($this->group, $this->leon, '<p>twice</p>');
        $this->pin($message->id, $this->me, '2026-12-01 10:00:00');
        $this->pin($message->id, $this->leon, '2026-12-02 10:00:00');

        $this->getJson("/api/groups/{$this->group->id}/pins")
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.pinned_by.name', 'Leon');
    }

    public function test_pinning_through_the_api_shows_up_and_unpinning_removes_it(): void
    {
        $message = $this->makeMessage($this->group, $this->leon, '<p>keep this</p>');

        $this->putJson("/api/messages/{$message->id}/pin", ['pinned' => true])->assertOk();
        $this->getJson("/api/groups/{$this->group->id}/pins")->assertJsonPath('0.pinned_by.id', $this->me->id);

        $this->putJson("/api/messages/{$message->id}/pin", ['pinned' => false])->assertOk();
        $this->getJson("/api/groups/{$this->group->id}/pins")->assertExactJson([]);
    }

    public function test_hides_pins_of_history_i_deleted_and_of_deleted_messages(): void
    {
        $old = $this->makeMessage($this->group, $this->leon, '<p>old</p>', ['created_at' => now()->subDay()]);
        $gone = $this->makeMessage($this->group, $this->leon, '<p>gone</p>');
        $this->pin($old->id, $this->leon, now()->subHours(2)->toDateTimeString());
        $this->pin($gone->id, $this->leon, now()->toDateTimeString());
        GroupsUsersConnection::where('group_id', $this->group->id)->where('user_id', $this->me->id)->update(['last_deleted_at' => now()->subHour()]);
        $gone->delete();

        $this->getJson("/api/groups/{$this->group->id}/pins")->assertExactJson([]);
    }

    public function test_requires_membership(): void
    {
        $foreign = $this->makeGroup([$this->leon], name: 'Foreign');

        $this->getJson("/api/groups/{$foreign->id}/pins")->assertNotFound();
    }
}
