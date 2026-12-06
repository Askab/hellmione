<?php

namespace Tests\Feature\Controllers\Api\File;

use App\Models\File;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File as FileFacade;
use Tests\TestCase;

class FileControllerTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Isolated upload folder (relative to storage/), so tests never touch real uploads.
     */
    private const TEST_UPLOAD_ROOT = 'framework/testing/api-file-controller';

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        config(['file.storage_user_upload_path' => self::TEST_UPLOAD_ROOT.'/users/{id}']);
        $this->user = User::factory()->create();
    }

    protected function tearDown(): void
    {
        FileFacade::deleteDirectory(storage_path(self::TEST_UPLOAD_ROOT));
        parent::tearDown();
    }

    private function storeOnDisk(string $name, string $contents): void
    {
        $directory = storage_path(self::TEST_UPLOAD_ROOT.'/users/'.$this->user->id);
        FileFacade::ensureDirectoryExists($directory);
        file_put_contents($directory.'/'.$name, $contents);
    }

    public function test_show_serves_stored_file(): void
    {
        $this->storeOnDisk('plate_1.png', 'fake-png');
        $file = File::create(['uploader_id' => $this->user->id, 'name' => 'plate_1.png', 'ext' => 'png', 'size' => 1]);
        $this->actingAs($this->user, 'sanctum');

        $response = $this->get("/api/files/{$file->id}");

        $response->assertOk();
        $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));
    }

    public function test_show_returns_404_for_unknown_record(): void
    {
        $this->actingAs($this->user, 'sanctum');

        $this->getJson('/api/files/999')->assertNotFound();
    }

    public function test_show_returns_404_when_file_is_missing_on_disk(): void
    {
        $file = File::create(['uploader_id' => $this->user->id, 'name' => 'gone.png', 'ext' => 'png', 'size' => 1]);
        $this->actingAs($this->user, 'sanctum');

        $this->getJson("/api/files/{$file->id}")->assertNotFound();
    }

    public function test_show_requires_authentication(): void
    {
        $this->getJson('/api/files/1')->assertUnauthorized();
    }

    private function attachment(string $name, string $ext, string $contents = 'x', array $attributes = []): File
    {
        $this->storeOnDisk($name, $contents);

        return File::create($attributes + ['uploader_id' => $this->user->id, 'name' => $name, 'ext' => $ext, 'size' => 1, 'is_attachment' => true]);
    }

    private function sendInGroup(File $file, array $members): void
    {
        $group = Group::create(['creator_id' => $this->user->id, 'type' => 2, 'name' => 'Squad']);
        foreach ($members as $member) {
            GroupsUsersConnection::create(['group_id' => $group->id, 'user_id' => $member->id, 'joined_at' => now()]);
        }
        $message = Message::create(['group_id' => $group->id, 'user_id' => $this->user->id, 'type' => 1, 'message' => '']);
        MessagesFilesConnection::create(['message_id' => $message->id, 'file_id' => $file->id]);
    }

    public function test_a_sent_attachment_is_visible_to_the_groups_members_only(): void
    {
        $member = User::factory()->create();
        $stranger = User::factory()->create();
        $file = $this->attachment('photo_1.png', 'png');
        $this->sendInGroup($file, [$this->user, $member]);

        $this->actingAs($member, 'sanctum')->get("/api/files/{$file->id}")->assertOk();
        $this->actingAs($stranger, 'sanctum')->get("/api/files/{$file->id}")->assertNotFound();
    }

    public function test_old_attachments_without_the_flag_are_protected_too(): void
    {
        $file = $this->attachment('legacy_1.pdf', 'pdf', 'x', ['is_attachment' => false]);
        $this->sendInGroup($file, [$this->user]);

        $this->actingAs(User::factory()->create(), 'sanctum')->get("/api/files/{$file->id}")->assertNotFound();
    }

    public function test_an_unsent_attachment_is_visible_to_its_uploader_only(): void
    {
        $file = $this->attachment('draft_1.png', 'png');

        $this->actingAs($this->user, 'sanctum')->get("/api/files/{$file->id}")->assertOk();
        $this->actingAs(User::factory()->create(), 'sanctum')->get("/api/files/{$file->id}")->assertNotFound();
    }

    public function test_text_and_code_are_served_as_plain_text_in_a_sandbox(): void
    {
        $file = $this->attachment('page_1.html', 'html', '<script>alert(1)</script>', ['original_name' => 'page.html']);
        $this->actingAs($this->user, 'sanctum');

        $response = $this->get("/api/files/{$file->id}");

        $response->assertOk();
        $this->assertSame('text/plain; charset=utf-8', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('sandbox', $response->headers->get('Content-Security-Policy'));
        $this->assertStringStartsWith('inline', $response->headers->get('Content-Disposition'));
    }

    public function test_svg_and_other_files_are_downloaded_with_their_original_name(): void
    {
        $svg = $this->attachment('logo_1.svg', 'svg', '<svg/>', ['original_name' => 'logo.svg']);
        $zip = $this->attachment('pack_1.zip', 'zip', 'PK', ['original_name' => 'my pack.zip']);
        $this->actingAs($this->user, 'sanctum');

        $this->assertStringStartsWith('attachment', $this->get("/api/files/{$svg->id}")->headers->get('Content-Disposition'));
        $this->assertStringContainsString('my pack.zip', $this->get("/api/files/{$zip->id}")->headers->get('Content-Disposition'));
    }

    public function test_download_parameter_saves_even_an_image(): void
    {
        $file = $this->attachment('photo_2.png', 'png');
        $this->actingAs($this->user, 'sanctum');

        $this->assertStringStartsWith('attachment', $this->get("/api/files/{$file->id}?download=1")->headers->get('Content-Disposition'));
    }

    public function test_range_requests_return_only_the_beginning(): void
    {
        $file = $this->attachment('long_1.log', 'log', str_repeat('a', 5000));
        $this->actingAs($this->user, 'sanctum');

        $response = $this->get("/api/files/{$file->id}", ['Range' => 'bytes=0-99']);

        $response->assertStatus(206);
        $this->assertSame('bytes 0-99/5000', $response->headers->get('Content-Range'));
    }
}
