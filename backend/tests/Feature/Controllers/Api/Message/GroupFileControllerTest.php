<?php

namespace Tests\Feature\Controllers\Api\Message;

use App\Models\File;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Models\User;

class GroupFileControllerTest extends ChatApiTestCase
{
    private User $leon;

    private Group $group;

    protected function setUp(): void
    {
        parent::setUp();
        $this->leon = User::factory()->create(['name' => 'Leon']);
        $this->group = $this->makeGroup([$this->me, $this->leon]);
    }

    private function send(User $author, string $name, array $message = [], ?Group $group = null): File
    {
        $ext = pathinfo($name, PATHINFO_EXTENSION);
        $file = File::create([
            'uploader_id' => $author->id, 'name' => 'stored_1712345678.'.$ext, 'original_name' => $name,
            'ext' => $ext, 'size' => 2, 'is_attachment' => true,
        ]);
        $sent = $this->makeMessage($group ?? $this->group, $author, '', $message);
        MessagesFilesConnection::create(['message_id' => $sent->id, 'file_id' => $file->id]);

        return $file;
    }

    private function names(array $query = []): array
    {
        return collect($this->getJson("/api/groups/{$this->group->id}/files?".http_build_query($query))->assertOk()->json('files'))
            ->pluck('name')->all();
    }

    public function test_lists_the_groups_files_newest_first_with_filter_options(): void
    {
        $this->send($this->leon, 'report.pdf');
        $photo = $this->send($this->me, 'photo.png');
        $this->send($this->leon, 'other group.zip', group: $this->makeGroup([$this->me], name: 'Other'));

        $this->getJson("/api/groups/{$this->group->id}/files")
            ->assertOk()
            ->assertJsonPath('files.0.id', $photo->id)
            ->assertJsonPath('files.0.name', 'photo.png')
            ->assertJsonPath('files.0.ext', 'png')
            ->assertJsonPath('files.0.kind', 'image')
            ->assertJsonPath('files.0.size', 2048)
            ->assertJsonPath('files.0.url', "/api/files/{$photo->id}")
            ->assertJsonPath('files.0.uploader', ['id' => $this->me->id, 'name' => 'Santy'])
            ->assertJsonPath('files.1.name', 'report.pdf')
            ->assertJsonCount(2, 'files')
            ->assertJsonPath('has_more', false)
            ->assertJsonPath('extensions', ['pdf', 'png'])
            ->assertJsonPath('uploaders', [['id' => $this->leon->id, 'name' => 'Leon'], ['id' => $this->me->id, 'name' => 'Santy']]);
    }

    public function test_searches_names_with_literal_wildcards(): void
    {
        $this->send($this->me, 'Budget_2026.xlsx');
        $this->send($this->me, 'Budget-2026.xlsx');
        $this->send($this->me, '100% done.txt');

        $this->assertSame(['Budget_2026.xlsx'], $this->names(['q' => 'get_20']));
        $this->assertSame(['100% done.txt'], $this->names(['q' => '0%']));
        $this->assertSame(['Budget-2026.xlsx', 'Budget_2026.xlsx'], $this->names(['q' => 'budget']));
    }

    public function test_filters_by_extension_uploader_and_date(): void
    {
        $this->send($this->me, 'old.pdf', ['created_at' => '2026-01-10 12:00:00']);
        $this->send($this->leon, 'mid.png', ['created_at' => '2026-03-15 23:59:00']);
        $this->send($this->leon, 'new.pdf', ['created_at' => '2026-06-01 08:00:00']);

        $this->assertSame(['new.pdf', 'old.pdf'], $this->names(['ext' => ['pdf']]));
        $this->assertSame(['new.pdf', 'mid.png'], $this->names(['uploader_id' => $this->leon->id]));
        $this->assertSame(['mid.png'], $this->names(['from' => '2026-03-15', 'to' => '2026-03-15']));
        $this->assertSame(['new.pdf'], $this->names(['ext' => ['pdf'], 'uploader_id' => $this->leon->id, 'from' => '2026-02-01']));
    }

    public function test_filters_by_kind_for_the_gallery(): void
    {
        $this->send($this->me, 'photo.JPG');
        $this->send($this->me, 'logo.svg');
        $this->send($this->me, 'report.pdf');
        $this->send($this->me, 'song.mp3');

        $this->assertSame(['logo.svg', 'photo.JPG'], $this->names(['kind' => 'image']));
        $this->assertSame(['song.mp3'], $this->names(['kind' => 'audio']));
        $this->getJson("/api/groups/{$this->group->id}/files?kind=file")->assertStatus(422)->assertJsonValidationErrors('kind');
    }

    public function test_pages_with_the_cursor(): void
    {
        config(['file.files_window_page_size' => 3]);
        foreach (range(1, 5) as $n) {
            $this->send($this->me, "file{$n}.txt");
        }

        $first = $this->getJson("/api/groups/{$this->group->id}/files")->assertOk();
        $this->assertSame(['file5.txt', 'file4.txt', 'file3.txt'], collect($first->json('files'))->pluck('name')->all());
        $this->assertTrue($first->json('has_more'));

        $cursor = collect($first->json('files'))->last()['cursor'];
        $second = $this->getJson("/api/groups/{$this->group->id}/files?cursor={$cursor}")->assertOk();

        $this->assertSame(['file2.txt', 'file1.txt'], collect($second->json('files'))->pluck('name')->all());
        $this->assertFalse($second->json('has_more'));
        // Filter options only come with the first page
        $this->assertNull($second->json('extensions'));
    }

    public function test_sorts_by_name_size_date_and_uploader(): void
    {
        $this->send($this->leon, 'beta.txt', ['created_at' => '2026-03-01 10:00:00'])->update(['size' => 9]);
        $this->send($this->me, 'Alpha.txt', ['created_at' => '2026-01-01 10:00:00'])->update(['size' => 10]);
        $this->send($this->leon, 'gamma.txt', ['created_at' => '2026-02-01 10:00:00'])->update(['size' => 100]);

        $this->assertSame(['Alpha.txt', 'beta.txt', 'gamma.txt'], $this->names(['sort' => 'name']));
        $this->assertSame(['gamma.txt', 'beta.txt', 'Alpha.txt'], $this->names(['sort' => 'name', 'direction' => 'desc']));
        // A number, not text: 100 > 10 > 9
        $this->assertSame(['gamma.txt', 'Alpha.txt', 'beta.txt'], $this->names(['sort' => 'size']));
        $this->assertSame(['beta.txt', 'Alpha.txt', 'gamma.txt'], $this->names(['sort' => 'size', 'direction' => 'asc']));
        $this->assertSame(['beta.txt', 'gamma.txt', 'Alpha.txt'], $this->names(['sort' => 'date']));
        $this->assertSame(['Alpha.txt', 'gamma.txt', 'beta.txt'], $this->names(['sort' => 'date', 'direction' => 'asc']));
        // Leon before Santy; files of the same uploader by link id
        $this->assertSame(['beta.txt', 'gamma.txt', 'Alpha.txt'], $this->names(['sort' => 'uploader']));
    }

    public function test_pages_through_equal_sort_values_without_repeating_or_skipping(): void
    {
        config(['file.files_window_page_size' => 2]);
        foreach (range(1, 5) as $n) {
            $this->send($this->me, 'same.txt');
        }

        $seen = [];
        $cursor = null;
        do {
            $page = $this->getJson("/api/groups/{$this->group->id}/files?".http_build_query(array_filter(['sort' => 'name', 'cursor' => $cursor])))->assertOk();
            $seen = [...$seen, ...collect($page->json('files'))->pluck('id')->all()];
            $cursor = collect($page->json('files'))->last()['cursor'] ?? null;
        } while ($page->json('has_more'));

        $this->assertCount(5, $seen);
        $this->assertCount(5, array_unique($seen));
    }

    public function test_hides_files_of_history_i_deleted(): void
    {
        $this->send($this->leon, 'before.pdf', ['created_at' => now()->subDay()]);
        GroupsUsersConnection::where('group_id', $this->group->id)->where('user_id', $this->me->id)->update(['last_deleted_at' => now()->subHour()]);
        $this->send($this->leon, 'after.pdf');

        $this->assertSame(['after.pdf'], $this->names());
    }

    public function test_deleted_messages_take_their_files_out_of_the_list(): void
    {
        $file = $this->send($this->leon, 'gone.pdf');
        Message::whereIn('id', MessagesFilesConnection::where('file_id', $file->id)->pluck('message_id'))->delete();

        $this->assertSame([], $this->names());
    }

    public function test_requires_membership(): void
    {
        $foreign = $this->makeGroup([$this->leon], name: 'Foreign');

        $this->getJson("/api/groups/{$foreign->id}/files")->assertNotFound();
    }

    public function test_validates_filters(): void
    {
        $this->getJson("/api/groups/{$this->group->id}/files?from=2026-05-01&to=2026-04-01")
            ->assertStatus(422)->assertJsonValidationErrors('to');
        $this->getJson("/api/groups/{$this->group->id}/files?from=yesterday")
            ->assertStatus(422)->assertJsonValidationErrors('from');
        $this->getJson("/api/groups/{$this->group->id}/files?ext[]=p%25df")
            ->assertStatus(422)->assertJsonValidationErrors('ext.0');
        $this->getJson("/api/groups/{$this->group->id}/files?sort=color")
            ->assertStatus(422)->assertJsonValidationErrors('sort');
        $this->getJson("/api/groups/{$this->group->id}/files?direction=up")
            ->assertStatus(422)->assertJsonValidationErrors('direction');
        $this->getJson("/api/groups/{$this->group->id}/files?cursor=not-a-cursor")
            ->assertStatus(422)->assertJsonValidationErrors('cursor');
    }
}
