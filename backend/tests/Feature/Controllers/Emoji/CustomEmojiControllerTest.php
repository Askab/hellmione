<?php

namespace Tests\Feature\Controllers\Emoji;

use App\Models\CustomEmoji;
use App\Models\User;
use App\Services\Interfaces\Emoji\ICustomEmojiService;
use App\Validators\Interfaces\Emoji\ICustomEmojiValidator;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Tests\TestCase;

class CustomEmojiControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // all

    public function test_all_returns_list_of_emojis(): void
    {
        $this->mock(ICustomEmojiService::class)
            ->shouldReceive('getAll')->andReturn(new EloquentCollection());

        $this->mock(ICustomEmojiValidator::class);

        $response = $this->get('/custom-emojis/all');

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['data']);
    }

    // create

    public function test_create_returns_200_with_messages_key_on_validation_error(): void
    {
        $this->mock(ICustomEmojiValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => true, 'data' => ['messages' => ['file_id required']]]);

        $this->mock(ICustomEmojiService::class);

        $response = $this->post('/custom-emojis/create', []);

        $response->assertStatus(200)->assertJsonPath('error', true)->assertJsonStructure(['messages']);
    }

    public function test_create_returns_success_when_service_creates_emoji(): void
    {
        $this->mock(ICustomEmojiValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['name' => ':smile:', 'file_id' => 1]]);

        $this->mock(ICustomEmojiService::class)
            ->shouldReceive('create')->andReturn(new CustomEmoji());

        $response = $this->post('/custom-emojis/create', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['message']);
    }

    public function test_create_returns_error_when_service_create_fails(): void
    {
        $this->mock(ICustomEmojiValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['name' => ':smile:', 'file_id' => 1]]);

        $this->mock(ICustomEmojiService::class)
            ->shouldReceive('create')->andReturn(null);

        $response = $this->post('/custom-emojis/create', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }

    // delete

    public function test_delete_returns_400_on_validation_error(): void
    {
        $this->mock(ICustomEmojiValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => true, 'data' => ['messages' => ['id required']]]);

        $this->mock(ICustomEmojiService::class);

        $response = $this->post('/custom-emojis/delete', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_delete_returns_success_when_emoji_is_deleted(): void
    {
        $emoji = new CustomEmoji();
        $emoji->id = 3;

        $this->mock(ICustomEmojiValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 3]]);

        $emojiServiceMock = $this->mock(ICustomEmojiService::class);
        $emojiServiceMock->shouldReceive('getById')->with(3)->andReturn($emoji);
        $emojiServiceMock->shouldReceive('delete')->with(3)->andReturn(true);

        $response = $this->post('/custom-emojis/delete', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }
}
