<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Models\File;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Models\User;
use App\Repositories\Interfaces\Message\IMessageRepository;

class MessageSearchTest extends ChatApiTestCase
{
    private User $leon;

    private Group $group;

    protected function setUp(): void
    {
        parent::setUp();
        $this->leon = User::factory()->create(['name' => 'Leon']);
        $this->group = $this->makeGroup([$this->me, $this->leon]);
    }

    /** A message with its search text (as sending through the API does) */
    private function say(User $author, string $html, array $overrides = [], array $files = []): Message
    {
        $message = $this->makeMessage($this->group, $author, $html, $overrides);
        foreach ($files as $name) {
            $file = File::create(['uploader_id' => $author->id, 'name' => 'x_1712345678.'.pathinfo($name, PATHINFO_EXTENSION), 'original_name' => $name, 'ext' => pathinfo($name, PATHINFO_EXTENSION), 'size' => 1, 'is_attachment' => true]);
            MessagesFilesConnection::create(['message_id' => $message->id, 'file_id' => $file->id]);
        }
        app(IMessageRepository::class)->refreshSearchText($message->id);

        return $message;
    }

    private function search(array $query): array
    {
        return $this->getJson("/api/groups/{$this->group->id}/messages/search?".http_build_query($query))->assertOk()->json();
    }

    private function ids(array $query): array
    {
        return array_column($this->search($query)['messages'], 'id');
    }

    public function test_finds_messages_containing_every_word_newest_first(): void
    {
        $a = $this->say($this->leon, '<p>Let us play <b>Resident</b> Evil tonight</p>');
        $b = $this->say($this->me, '<p>evil laugh</p>');
        $this->say($this->me, '<p>something else</p>');

        $result = $this->search(['q' => 'evil']);
        $this->assertSame([$b->id, $a->id], array_column($result['messages'], 'id'));
        $this->assertSame(2, $result['total']);
        $this->assertFalse($result['has_more']);
        $this->assertSame('Leon', $result['messages'][1]['author']['name']);

        $this->assertSame([$a->id], $this->ids(['q' => 'tonight  EVIL']));
    }

    public function test_ignores_html_but_is_accent_and_case_insensitive(): void
    {
        $this->say($this->me, '<p><span style="color: #ff0000">Szép</span> Képek</p>');

        $this->assertSame([], $this->ids(['q' => 'color']));
        $this->assertSame([], $this->ids(['q' => 'span']));
        $this->assertCount(1, $this->ids(['q' => 'kepek']));
        $this->assertCount(1, $this->ids(['q' => 'SZEP']));
    }

    public function test_wildcards_are_literal_and_emoticons_files_and_gifs_are_searchable(): void
    {
        $percent = $this->say($this->me, '<p>100% sure</p>');
        $this->say($this->me, '<p>1000 sure</p>');
        $emoticon = $this->say($this->me, '<p><img class="custom-emoticon" src="/api/files/3" alt=":pepe:"></p>');
        $file = $this->say($this->me, '', files: ['budget_2026.xlsx']);
        $gif = $this->say($this->me, '', ['gif' => ['id' => '1', 'title' => 'Party cat', 'url' => 'https://static.klipy.com/a', 'preview_url' => 'https://static.klipy.com/b', 'width' => 1, 'height' => 1]]);

        $this->assertSame([$percent->id], $this->ids(['q' => '0%']));
        $this->assertSame([$emoticon->id], $this->ids(['q' => ':pepe:']));
        $this->assertSame([$file->id], $this->ids(['q' => 'budget_2026']));
        $this->assertSame([$gif->id], $this->ids(['q' => 'party']));
    }

    public function test_filters_by_author_attachment_kind_link_and_gif(): void
    {
        $image = $this->say($this->leon, '<p>look</p>', files: ['cat.PNG']);
        $pdf = $this->say($this->me, '<p>doc</p>', files: ['report.pdf']);
        $link = $this->say($this->me, '<p><a rel="noopener" href="https://example.com">https://example.com</a></p>');
        $gif = $this->say($this->leon, '', ['gif' => ['id' => '1', 'title' => 'Hi', 'url' => 'https://static.klipy.com/a', 'preview_url' => 'https://static.klipy.com/b', 'width' => 1, 'height' => 1]]);
        $legacyGif = $this->say($this->me, '<p><img class="gif-message-thumbnail" src="https://static.klipy.com/x.gif"></p>');

        $this->assertSame([$gif->id, $image->id], $this->ids(['from' => $this->leon->id]));
        $this->assertSame([$image->id], $this->ids(['has' => ['image']]));
        $this->assertSame([$pdf->id, $image->id], $this->ids(['has' => ['file']]));
        $this->assertSame([$link->id], $this->ids(['has' => ['link']]));
        $this->assertSame([$legacyGif->id, $gif->id], $this->ids(['has' => ['gif']]));
        $this->assertSame([$image->id], $this->ids(['has' => ['file'], 'from' => $this->leon->id]));
    }

    public function test_filters_by_date(): void
    {
        $old = $this->say($this->me, '<p>a</p>', ['created_at' => '2026-01-10 12:00:00']);
        $mid = $this->say($this->me, '<p>a</p>', ['created_at' => '2026-03-15 23:59:00']);
        $new = $this->say($this->me, '<p>a</p>', ['created_at' => '2026-06-01 08:00:00']);

        $this->assertSame([$mid->id], $this->ids(['during' => '2026-03-15']));
        $this->assertSame([$mid->id, $old->id], $this->ids(['before' => '2026-03-16']));
        $this->assertSame([$new->id], $this->ids(['after' => '2026-03-15']));
    }

    public function test_sorts_and_pages_with_the_cursor(): void
    {
        $messages = collect(range(1, 27))->map(fn ($n) => $this->say($this->me, "<p>hit {$n}</p>"));

        $first = $this->search(['q' => 'hit']);
        $this->assertCount(25, $first['messages']);
        $this->assertSame(27, $first['total']);
        $this->assertTrue($first['has_more']);

        $second = $this->search(['q' => 'hit', 'cursor' => end($first['messages'])['id']]);
        $this->assertSame([$messages[1]->id, $messages[0]->id], array_column($second['messages'], 'id'));
        $this->assertNull($second['total']);
        $this->assertFalse($second['has_more']);

        $this->assertSame($messages[0]->id, $this->search(['q' => 'hit', 'sort' => 'oldest'])['messages'][0]['id']);
    }

    public function test_skips_history_i_deleted_notices_and_other_groups(): void
    {
        $this->say($this->me, '<p>secret old</p>', ['created_at' => now()->subDay()]);
        GroupsUsersConnection::where('group_id', $this->group->id)->where('user_id', $this->me->id)->update(['last_deleted_at' => now()->subHour()]);
        $visible = $this->say($this->me, '<p>secret new</p>');
        $this->say($this->me, '<p>secret notice</p>', ['type' => 2]);
        $other = $this->makeGroup([$this->me], name: 'Other');
        app(IMessageRepository::class)->refreshSearchText($this->makeMessage($other, $this->me, '<p>secret elsewhere</p>')->id);

        $this->assertSame([$visible->id], $this->ids(['q' => 'secret']));
    }

    public function test_requires_membership_and_something_to_search(): void
    {
        $foreign = $this->makeGroup([$this->leon], name: 'Foreign');
        $this->getJson("/api/groups/{$foreign->id}/messages/search?q=a")->assertNotFound();

        $this->getJson("/api/groups/{$this->group->id}/messages/search?q=%20")->assertStatus(422)->assertJsonValidationErrors('q');
        $this->getJson("/api/groups/{$this->group->id}/messages/search?q=a&has[]=sticker")->assertStatus(422)->assertJsonValidationErrors('has.0');
        $this->getJson("/api/groups/{$this->group->id}/messages/search?during=tomorrow")->assertStatus(422)->assertJsonValidationErrors('during');
    }

    public function test_sent_and_edited_messages_are_indexed(): void
    {
        $id = $this->postJson("/api/groups/{$this->group->id}/messages", ['html' => 'first <b>version</b>'])->assertCreated()->json('id');
        $this->assertSame([$id], $this->ids(['q' => 'first version']));

        $this->patchJson("/api/messages/{$id}", ['html' => 'second'])->assertOk();
        $this->assertSame([], $this->ids(['q' => 'first']));
        $this->assertSame([$id], $this->ids(['q' => 'second']));
    }

    public function test_removing_an_attachment_reindexes_the_message(): void
    {
        $message = $this->say($this->me, '<p>files</p>', files: ['keep.txt', 'drop.txt']);
        $drop = File::where('original_name', 'drop.txt')->first();

        $this->deleteJson("/api/messages/{$message->id}/files/{$drop->id}")->assertNoContent();

        $this->assertSame([], $this->ids(['q' => 'drop']));
        $this->assertSame([$message->id], $this->ids(['q' => 'keep']));
    }

    public function test_jumps_around_a_message_and_pages_newer_messages(): void
    {
        $messages = collect(range(1, 40))->map(fn ($n) => $this->makeMessage($this->group, $this->me, "<p>m{$n}</p>"));
        $target = $messages[19];

        $around = collect($this->getJson("/api/groups/{$this->group->id}/messages?around={$target->id}")->assertOk()->json())->pluck('id');
        $this->assertSame($messages->slice(4, 31)->pluck('id')->values()->all(), $around->all());
        $this->assertContains($target->id, $around);

        $newer = collect($this->getJson("/api/groups/{$this->group->id}/messages?after={$messages[34]->id}")->assertOk()->json())->pluck('id');
        $this->assertSame($messages->slice(35)->pluck('id')->values()->all(), $newer->all());

        $this->getJson("/api/groups/{$this->group->id}/messages?before=5&around=3")->assertStatus(422);
    }
}
