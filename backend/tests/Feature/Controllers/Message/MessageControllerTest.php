<?php

namespace Tests\Feature\Controllers\Message;

use App\Models\Message;
use App\Models\User;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Message\IMessageValidator;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Tests\TestCase;

class MessageControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // create

    public function test_create_returns_400_on_validation_error(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/message/create', []);

        $response->assertStatus(400);
    }

    public function test_create_returns_400_when_user_is_not_a_member(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5, 'message' => 'Hello']]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('checkUserIsMember')->with(5, 1)->andReturn(false);

        $this->mock(IMessageService::class);

        $response = $this->post('/message/create', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_create_returns_message_on_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);
        $message = new Message();
        $message->id = 42;
        // Suppress $appends: created_unix_timestamp calls created_at->getTimestamp() which throws when null
        $message->setAppends([]);

        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateNew')
            ->andReturn(['error' => false, 'data' => ['group_id' => 5, 'message' => 'Hello']]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('checkUserIsMember')->with(5, 1)->andReturn(true);

        $this->mock(IMessageService::class)
            ->shouldReceive('sendMessage')->andReturn($message);

        $response = $this->post('/message/create', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // update

    public function test_update_returns_400_on_validation_error(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateUpdate')
            ->andReturn(['error' => true, 'data' => ['messages' => ['id required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/message/update', []);

        $response->assertStatus(400);
    }

    public function test_update_returns_updated_message(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateUpdate')
            ->andReturn(['error' => false, 'data' => ['id' => 5, 'group_id' => 1, 'message' => 'Edited']]);

        // IMessageService::update() returns bool
        $this->mock(IMessageService::class)
            ->shouldReceive('update')->with(5, ['group_id' => 1, 'message' => 'Edited'])->andReturn(true);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/message/update', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // delete

    public function test_delete_returns_400_on_validation_error(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => true, 'data' => ['messages' => ['id required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/message/delete', []);

        $response->assertStatus(400);
    }

    public function test_delete_returns_success(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 7]]);

        $this->mock(IMessageService::class)
            ->shouldReceive('delete')->with(7)->andReturn(true);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/message/delete', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // seenNow

    public function test_seen_now_returns_400_on_validation_error(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateSeenNow')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/message/seen-now', []);

        $response->assertStatus(400);
    }

    public function test_seen_now_returns_400_when_user_is_not_a_member(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateSeenNow')
            ->andReturn(['error' => false, 'data' => ['group_id' => 3]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('checkUserIsMember')->with(3, 1)->andReturn(false);

        $this->mock(IMessageService::class);

        $response = $this->post('/message/seen-now', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_seen_now_returns_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateSeenNow')
            ->andReturn(['error' => false, 'data' => ['group_id' => 3]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('checkUserIsMember')->with(3, 1)->andReturn(true);

        $this->mock(IMessageService::class)
            ->shouldReceive('handleSeenAt')->with(3)->andReturn(true);

        $response = $this->post('/message/seen-now', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    // search

    public function test_search_returns_400_on_validation_error(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateSearch')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);
        $this->mock(IMessageService::class);

        $response = $this->post('/message/search', []);

        $response->assertStatus(400);
    }

    public function test_search_returns_results(): void
    {
        $this->mock(IMessageValidator::class)
            ->shouldReceive('validateSearch')
            ->andReturn(['error' => false, 'data' => ['group_id' => 2, 'query' => 'hello']]);

        $this->mock(IMessageService::class)
            ->shouldReceive('search')->with(2, 'hello')->andReturn(new EloquentCollection());

        $this->mock(IUserService::class);
        $this->mock(IGroupService::class);

        $response = $this->post('/message/search', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }
}
