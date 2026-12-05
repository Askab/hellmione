<?php

namespace Tests\Feature\Controllers\Emoji;

use App\Models\MessageReaction;
use App\Models\User;
use App\Services\Interfaces\Emoji\IMessageReactionService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Emoji\IMessageReactionValidator;
use Tests\TestCase;

class MessageReactionControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // toggle

    public function test_toggle_returns_error_status_on_validation_failure(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        // Controller reads $validatedData['message'] on error (not 'data') — matches that shape here
        $this->mock(IMessageReactionValidator::class)
            ->shouldReceive('validateToggle')
            ->andReturn(['error' => true, 'message' => 'Validation failed']);

        $this->mock(IMessageReactionService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/message/react', []);

        $response->assertStatus(200)->assertJsonPath('status', 'error');
    }

    public function test_toggle_returns_added_status_when_reaction_is_created(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        // toggle() returns MessageReaction — truthy id means 'added'
        $model = new MessageReaction();
        $model->id = 55;

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IMessageReactionValidator::class)
            ->shouldReceive('validateToggle')
            ->andReturn(['error' => false, 'data' => ['message_id' => 10, 'group_id' => 2, 'emoji' => ':+1:']]);

        $reactionServiceMock = $this->mock(IMessageReactionService::class);
        $reactionServiceMock->shouldReceive('toggle')->andReturn($model);
        // sendReaction() is void — no andReturn needed
        $reactionServiceMock->shouldReceive('sendReaction');

        $this->mock(IMessageService::class);

        $response = $this->post('/message/react', []);

        $response->assertStatus(200)
            ->assertJsonPath('message_id', 10)
            ->assertJsonPath('emoji', ':+1:')
            ->assertJsonPath('status', 'added');
    }

    public function test_toggle_returns_removed_status_when_reaction_is_deleted(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        // id is null means 'removed'
        $model = new MessageReaction();

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IMessageReactionValidator::class)
            ->shouldReceive('validateToggle')
            ->andReturn(['error' => false, 'data' => ['message_id' => 10, 'group_id' => 2, 'emoji' => ':+1:']]);

        $reactionServiceMock = $this->mock(IMessageReactionService::class);
        $reactionServiceMock->shouldReceive('toggle')->andReturn($model);
        $reactionServiceMock->shouldReceive('sendReaction');

        $this->mock(IMessageService::class);

        $response = $this->post('/message/react', []);

        $response->assertStatus(200)->assertJsonPath('status', 'removed');
    }

    // getReactionsFor

    public function test_get_reactions_for_returns_error_status_on_validation_failure(): void
    {
        $this->mock(IMessageReactionValidator::class)
            ->shouldReceive('validateGetReactions')
            ->andReturn(['error' => true, 'message' => 'Validation failed']);

        $this->mock(IMessageReactionService::class);
        $this->mock(IMessageService::class);
        $this->mock(IUserService::class);

        $response = $this->post('/message/get-reactions', []);

        $response->assertStatus(200)->assertJsonPath('status', 'error');
    }

    public function test_get_reactions_for_returns_reaction_data(): void
    {
        $this->mock(IMessageReactionValidator::class)
            ->shouldReceive('validateGetReactions')
            ->andReturn(['error' => false, 'data' => ['message_id' => 7]]);

        $this->mock(IMessageService::class)
            ->shouldReceive('getMessageReactions')->with(7)->andReturn([]);

        $this->mock(IMessageReactionService::class);
        $this->mock(IUserService::class);

        $response = $this->post('/message/get-reactions', []);

        $response->assertStatus(200)->assertJsonStructure(['data']);
    }
}
