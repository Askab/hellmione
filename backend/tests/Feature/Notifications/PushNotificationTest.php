<?php

namespace Tests\Feature\Notifications;

use App\Models\GroupsUsersConnection;
use App\Models\User;
use App\Notifications\NewMessageNotification;
use App\Services\Interfaces\Message\IMessageService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Notification;
use Tests\Feature\Controllers\Api\Message\ChatApiTestCase;

// ChatApiTestCase fakes notifications
class PushNotificationTest extends ChatApiTestCase
{
    private User $leon;

    private User $ada;

    protected function setUp(): void
    {
        parent::setUp();
        $this->leon = User::factory()->create(['name' => 'Leon', 'user_status_id' => 1]);
        $this->ada = User::factory()->create(['name' => 'Ada', 'user_status_id' => 1]);
    }

    private function sent(User $user): array
    {
        return Notification::sent($user, NewMessageNotification::class)->all();
    }

    public function test_group_members_get_a_push_with_the_author_but_not_the_author(): void
    {
        $group = $this->makeGroup([$this->me, $this->leon, $this->ada], name: 'Raccoon City');

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'hello <b>there</b>'])->assertCreated();

        [$push] = $this->sent($this->leon);
        $this->assertSame('Raccoon City', $push->title);
        $this->assertSame('Santy: hello there', $push->body);
        $this->assertSame($group->id, $push->groupId);
        $this->assertFalse($push->mention);
        $this->assertCount(1, $this->sent($this->ada));
        Notification::assertNotSentTo($this->me, NewMessageNotification::class);
    }

    public function test_private_chats_are_titled_with_the_author(): void
    {
        $chat = $this->makeGroup([$this->me, $this->leon], type: 1);

        $this->postJson("/api/groups/{$chat->id}/messages", ['html' => 'psst'])->assertCreated();

        [$push] = $this->sent($this->leon);
        $this->assertSame(['Santy', 'psst'], [$push->title, $push->body]);
    }

    public function test_busy_members_and_system_messages_get_nothing(): void
    {
        $this->leon->forceFill(['user_status_id' => 3])->save();
        $group = $this->makeGroup([$this->me, $this->leon, $this->ada]);

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'hi'])->assertCreated();
        $this->assertSame([], $this->sent($this->leon));

        app(IMessageService::class)->sendMessage(['group_id' => $group->id, 'user_id' => $this->ada->id, 'message' => ''], 2, true);
        // Only the earlier normal message
        $this->assertCount(1, $this->sent($this->ada));
    }

    public function test_muted_conversations_notify_only_mentions(): void
    {
        $group = $this->makeGroup([$this->me, $this->leon, $this->ada]);
        GroupsUsersConnection::where('group_id', $group->id)->whereIn('user_id', [$this->leon->id, $this->ada->id])->update(['muted_until' => now()->addHour()]);

        $this->postJson("/api/groups/{$group->id}/messages", ['html' => 'quiet'])->assertCreated();
        $this->assertSame([], $this->sent($this->leon));

        $this->postJson("/api/groups/{$group->id}/messages", [
            'html' => 'look <span class="mention" data-mention="user" data-user-id="'.$this->leon->id.'">@Leon</span>',
        ])->assertCreated();

        [$push] = $this->sent($this->leon);
        $this->assertTrue($push->mention);
        $this->assertSame('Santy mentioned you: look @Leon', $push->body);
        $this->assertSame([], $this->sent($this->ada));
    }

    public function test_gifs_without_text_are_described(): void
    {
        $chat = $this->makeGroup([$this->me, $this->leon], type: 1);

        $this->postJson("/api/groups/{$chat->id}/messages", ['html' => '', 'gif' => [
            'id' => '1', 'title' => '', 'url' => 'https://static.klipy.com/a', 'preview_url' => 'https://static.klipy.com/b', 'width' => 1, 'height' => 1,
        ]])->assertCreated();

        $this->assertSame('GIF', $this->sent($this->leon)[0]->body);
    }

    public function test_the_web_push_payload(): void
    {
        config(['app.frontend_url' => 'https://hellmione.test']);
        $push = new NewMessageNotification('Squad', 'Santy: hi', 5, true);

        $payload = $push->toWebPush($this->leon, $push)->toArray();

        $this->assertSame('Squad', $payload['title']);
        $this->assertSame('group-5', $payload['tag']);
        $this->assertTrue($payload['renotify']);
        $this->assertSame(['url' => 'https://hellmione.test/groups/5', 'mention' => true], $payload['data']);
        $this->assertInstanceOf(ShouldQueue::class, $push);
    }

    public function test_push_config_gives_the_public_key_only(): void
    {
        config(['webpush.vapid.public_key' => 'PUBLIC', 'webpush.vapid.private_key' => 'SECRET']);

        $this->getJson('/api/push/config')->assertOk()->assertExactJson(['public_key' => 'PUBLIC']);
    }
}
