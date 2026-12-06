<?php

namespace Tests\Feature\Controllers\Api\File;

use App\Models\File;
use App\Models\User;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Mockery;
use Tests\TestCase;

class AttachmentControllerTest extends TestCase
{
    use RefreshDatabase;

    // 1×1 transparent PNG
    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user, 'sanctum');
    }

    /**
     * Uploads can't be moved in tests (move_uploaded_file): the service is mocked.
     */
    private function expectUpload(string $originalName, string $mimePrefix, string $ext, float $sizeKb = 1): void
    {
        $this->mock(IFileService::class)
            ->shouldReceive('upload')
            ->once()
            ->with(Mockery::type(UploadedFile::class), Mockery::on(fn ($attributes) => $attributes['original_name'] === $originalName
                && str_starts_with($attributes['mime'], $mimePrefix)
                && $attributes['is_attachment'] === true))
            ->andReturnUsing(fn () => File::create([
                'uploader_id' => $this->user->id,
                'name' => 'stored_1712345678.'.$ext,
                'original_name' => $originalName,
                'ext' => $ext,
                'mime' => $mimePrefix,
                'size' => $sizeKb,
                'is_attachment' => true,
            ]));
    }

    public function test_uploads_an_image(): void
    {
        $this->expectUpload('cat picture.png', 'image/png', 'png', 2);

        $response = $this->post('/api/attachments', [
            'file' => UploadedFile::fake()->createWithContent('cat picture.png', base64_decode(self::PNG)),
        ], ['Accept' => 'application/json']);

        $response->assertCreated()
            ->assertJsonPath('name', 'cat picture.png')
            ->assertJsonPath('ext', 'png')
            ->assertJsonPath('kind', 'image')
            ->assertJsonPath('size', 2048)
            ->assertJsonPath('url', '/api/files/'.$response->json('id'));
    }

    public function test_uploads_source_code_as_text(): void
    {
        $this->expectUpload('app.js', 'text/', 'js');

        $this->post('/api/attachments', [
            'file' => UploadedFile::fake()->createWithContent('app.js', "const a = 1;\nconsole.log(a);\n"),
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('kind', 'text');
    }

    public function test_rejects_disallowed_extensions(): void
    {
        $this->post('/api/attachments', [
            'file' => UploadedFile::fake()->createWithContent('setup.exe', 'MZ binary'),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');
    }

    public function test_rejects_an_image_that_is_not_an_image(): void
    {
        $this->post('/api/attachments', [
            'file' => UploadedFile::fake()->createWithContent('cat.png', '<?php echo "hi"; ?>'),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');
    }

    public function test_rejects_binary_content_disguised_as_text(): void
    {
        $this->post('/api/attachments', [
            'file' => UploadedFile::fake()->createWithContent('notes.txt', base64_decode(self::PNG)),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');
    }

    public function test_rejects_files_over_the_size_limit(): void
    {
        config(['file.max_file_size' => 2048]);

        $this->post('/api/attachments', [
            'file' => UploadedFile::fake()->create('big.pdf', 3, 'application/pdf'),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('file');
    }

    public function test_requires_a_file(): void
    {
        $this->postJson('/api/attachments', [])->assertStatus(422)->assertJsonValidationErrors('file');
    }

    public function test_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->postJson('/api/attachments', [])->assertUnauthorized();
    }
}
