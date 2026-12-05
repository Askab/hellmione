<?php

namespace Tests\Feature\Controllers\Api\Emoji;

use App\Models\CustomEmoji;
use App\Models\User;
use App\Services\Interfaces\Emoji\ICustomEmojiService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Testing\TestResponse;
use Mockery;
use Tests\TestCase;

class CustomEmojiControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(), 'sanctum');
    }

    private function postMultipart(string $url, array $data): TestResponse
    {
        return $this->post($url, $data, ['Accept' => 'application/json']);
    }

    public function test_index_lists_emojis_with_urls(): void
    {
        $emoji = CustomEmoji::create(['name' => 'trollface', 'file_id' => 12]);

        $this->getJson('/api/emojis')
            ->assertOk()
            ->assertJsonPath('0.id', $emoji->id)
            ->assertJsonPath('0.name', 'trollface')
            ->assertJsonPath('0.url', '/api/files/12');
    }

    public function test_store_creates_emoji_through_service(): void
    {
        $this->mock(ICustomEmojiService::class)
            ->shouldReceive('createFromUpload')
            ->once()
            ->with('HAHAH', Mockery::type(UploadedFile::class))
            ->andReturn((new CustomEmoji(['name' => 'HAHAH', 'file_id' => 5]))->forceFill(['id' => 9]));

        $this->postMultipart('/api/emojis', ['name' => 'HAHAH', 'image' => UploadedFile::fake()->image('haha.png')])
            ->assertCreated()
            ->assertJsonPath('id', 9)
            ->assertJsonPath('url', '/api/files/5');
    }

    public function test_store_rejects_duplicate_name(): void
    {
        CustomEmoji::create(['name' => 'wednesday', 'file_id' => 1]);
        $this->mock(ICustomEmojiService::class)->shouldNotReceive('createFromUpload');

        $this->postMultipart('/api/emojis', ['name' => 'wednesday', 'image' => UploadedFile::fake()->image('w.png')])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_store_rejects_name_with_spaces_or_colons(): void
    {
        $this->mock(ICustomEmojiService::class)->shouldNotReceive('createFromUpload');

        $this->postMultipart('/api/emojis', ['name' => 'my :emoji:', 'image' => UploadedFile::fake()->image('w.png')])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_store_rejects_image_over_5_mb(): void
    {
        $this->mock(ICustomEmojiService::class)->shouldNotReceive('createFromUpload');

        $this->postMultipart('/api/emojis', ['name' => 'big', 'image' => UploadedFile::fake()->image('big.png')->size(5121)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_store_requires_image(): void
    {
        $this->postJson('/api/emojis', ['name' => 'x'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_store_returns_500_when_upload_fails(): void
    {
        $this->mock(ICustomEmojiService::class)->shouldReceive('createFromUpload')->andReturn(null);

        $this->postMultipart('/api/emojis', ['name' => 'x', 'image' => UploadedFile::fake()->image('x.png')])
            ->assertStatus(500);
    }

    public function test_update_image_replaces_image(): void
    {
        $emoji = CustomEmoji::create(['name' => 'trollface', 'file_id' => 12]);
        $service = $this->mock(ICustomEmojiService::class);
        $service->shouldReceive('getById')->with($emoji->id)->andReturn($emoji);
        $service->shouldReceive('replaceImage')->once()->with($emoji->id, Mockery::type(UploadedFile::class))->andReturn(true);

        $this->postMultipart("/api/emojis/{$emoji->id}/image", ['image' => UploadedFile::fake()->image('new.gif')])
            ->assertOk()
            ->assertJsonPath('name', 'trollface');
    }

    public function test_update_image_returns_404_for_unknown_emoji(): void
    {
        $this->postMultipart('/api/emojis/999/image', ['image' => UploadedFile::fake()->image('new.gif')])
            ->assertNotFound();
    }

    public function test_destroy_deletes_emoji(): void
    {
        $emoji = CustomEmoji::create(['name' => 'trollface', 'file_id' => 12]);

        $this->deleteJson("/api/emojis/{$emoji->id}")->assertNoContent();
        $this->assertDatabaseMissing('custom_emojis', ['id' => $emoji->id]);
    }

    public function test_destroy_returns_404_for_unknown_emoji(): void
    {
        $this->deleteJson('/api/emojis/999')->assertNotFound();
    }

    public function test_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/emojis')->assertUnauthorized();
    }
}
