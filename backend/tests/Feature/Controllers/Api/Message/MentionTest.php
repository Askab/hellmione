<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Models\Group;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;

class MentionTest extends ChatApiTestCase
{
    private User $leon;

    private User $ada;

    private Group $group;

    protected function setUp(): void
    {
        parent::setUp();
        $this->leon = User::factory()->create(['name' => 'Leon', 'user_status_id' => 1]);
        $this->ada = User::factory()->create(['name' => 'Ada', 'user_status_id' => 7]);
        $this->group = $this->makeGroup([$this->me, $this->leon, $this->ada]);
    }

    private function chip(User $user): string
    {
        return '<span class="mention" data-mention="user" data-user-id="'.$user->id.'">@'.$user->name.'</span>';
    }

    private function send(string $html): TestResponse
    {
        return $this->postJson("/api/groups/{$this->group->id}/messages", ['html' => $html]);
    }

    private function mentioned(int $messageId): array
    {
        return DB::table('message_mentions')->where('message_id', $messageId)->orderBy('mentioned_user_id')->pluck('mentioned_user_id')->map(fn ($id) => (int) $id)->all();
    }

    public function test_mentions_a_member_and_keeps_the_chip(): void
    {
        $response = $this->send('hi '.$this->chip($this->leon).'!')->assertCreated();

        $this->assertSame('<p>hi <span class="mention" data-mention="user" data-user-id="'.$this->leon->id.'">@Leon</span>!</p>', $response->json('html'));
        $this->assertSame([$this->leon->id], $this->mentioned($response->json('id')));
        $this->assertFalse($response->json('mentions_me'));

        $this->actingAs($this->leon, 'sanctum');
        $this->getJson("/api/messages/{$response->json('id')}")->assertJsonPath('mentions_me', true);
        $this->getJson('/api/groups')->assertJsonPath('0.unread_mentions_count', 1);
    }

    public function test_everyone_notifies_all_members_here_only_the_online_ones_never_the_author(): void
    {
        $everyone = $this->send('<span class="mention" data-mention="everyone">@everyone</span> '.$this->chip($this->me))->json('id');
        $here = $this->send('<span class="mention" data-mention="here">@here</span>')->json('id');

        $this->assertEqualsCanonicalizing([$this->leon->id, $this->ada->id], $this->mentioned($everyone));
        // Ada is offline
        $this->assertSame([$this->leon->id], $this->mentioned($here));
    }

    public function test_members_only(): void
    {
        $stranger = User::factory()->create();

        $this->send('hey '.$this->chip($stranger))
            ->assertStatus(422)
            ->assertJsonPath('errors.html.0', 'You can only mention members of this conversation.');
    }

    public function test_only_the_exact_chip_forms_survive(): void
    {
        $html = $this->send(
            '<span class="mention evil" data-mention="user" data-user-id="'.$this->leon->id.'" style="color:red" onclick="x()"><b>@Leon</b></span>'
            .'<span class="mention" data-mention="admins">@admins</span>'
            .'<span class="timestamp" data-time="1765290600" data-format="R">in 2 hours</span>'
            .'<span class="timestamp" data-time="soon" data-format="R">later</span>'
            .'<span class="game-mention">🎮 Resident Evil 4 https://x.example</span>'
        )->assertCreated()->json('html');

        $this->assertStringContainsString('<span class="mention" data-mention="user" data-user-id="'.$this->leon->id.'">@Leon</span>', $html);
        $this->assertStringNotContainsString('onclick', $html);
        $this->assertStringNotContainsString('admins"', $html);
        $this->assertStringContainsString('@admins', $html);
        $this->assertStringContainsString('<span class="timestamp" data-time="1765290600" data-format="R">in 2 hours</span>', $html);
        $this->assertStringNotContainsString('data-time="soon"', $html);
        // A game name is not turned into a link
        $this->assertStringContainsString('<span class="game-mention">🎮 Resident Evil 4 https://x.example</span>', $html);
    }

    public function test_editing_replaces_the_mentions(): void
    {
        $id = $this->send($this->chip($this->leon))->json('id');

        $this->patchJson("/api/messages/{$id}", ['html' => 'now '.$this->chip($this->ada)])->assertOk();

        $this->assertSame([$this->ada->id], $this->mentioned($id));
    }

    public function test_mentions_are_searchable_by_name(): void
    {
        $id = $this->send('ping '.$this->chip($this->leon))->json('id');

        $this->getJson("/api/groups/{$this->group->id}/messages/search?q=@leon")->assertJsonPath('messages.0.id', $id);
    }
}
