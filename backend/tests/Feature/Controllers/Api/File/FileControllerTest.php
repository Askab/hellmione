<?php

namespace Tests\Feature\Controllers\Api\File;

use App\Models\File;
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
}
