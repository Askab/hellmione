<?php

namespace Tests\Feature\Controllers;

use App\Models\User;
use App\Services\Interfaces\Common\ICacheService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Voice\IVoiceValidator;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class VoiceControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
        Event::fake();
    }

    // joinCall

    public function test_join_call_returns_400_on_validation_error(): void
    {
        $this->mock(IVoiceValidator::class)
            ->shouldReceive('validateJoin')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IGroupService::class);
        $this->mock(IUserService::class);
        $this->mock(ICacheService::class);

        $response = $this->post('/voice/join', []);

        $response->assertStatus(400);
    }

    public function test_join_call_returns_400_when_user_is_not_a_member(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IVoiceValidator::class)
            ->shouldReceive('validateJoin')
            ->andReturn(['error' => false, 'data' => ['group_id' => 10]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('getGroupMemberIds')->with(10)->andReturn(collect([2, 3]));

        $this->mock(ICacheService::class);

        $response = $this->post('/voice/join', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_join_call_returns_started_at_and_participants_on_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IVoiceValidator::class)
            ->shouldReceive('validateJoin')
            ->andReturn(['error' => false, 'data' => ['group_id' => 10]]);

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(IGroupService::class)
            ->shouldReceive('getGroupMemberIds')->with(10)->andReturn(collect([1, 2, 3]));

        $this->mock(ICacheService::class)
            ->shouldReceive('joinCall')->with(10)->andReturn(['startTime' => '2025-01-01 12:00:00', 'userCount' => 1]);

        $response = $this->post('/voice/join', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', false)
            ->assertJsonStructure(['data' => ['started_at', 'participants']]);
    }

    // leaveCall

    public function test_leave_call_returns_400_on_validation_error(): void
    {
        $this->mock(IVoiceValidator::class)
            ->shouldReceive('validateLeave')
            ->andReturn(['error' => true, 'data' => ['messages' => ['group_id required']]]);

        $this->mock(IGroupService::class);
        $this->mock(IUserService::class);
        $this->mock(ICacheService::class);

        $response = $this->post('/voice/leave', []);

        $response->assertStatus(400);
    }

    public function test_leave_call_returns_400_when_user_is_not_a_member(): void
    {
        $this->mock(IVoiceValidator::class)
            ->shouldReceive('validateLeave')
            ->andReturn(['error' => false, 'data' => ['group_id' => 10, 'user_id' => 99]]);

        $this->mock(IGroupService::class)
            ->shouldReceive('getGroupMemberIds')->with(10)->andReturn(collect([1, 2]));

        $this->mock(IUserService::class);
        $this->mock(ICacheService::class);

        $response = $this->post('/voice/leave', []);

        $response->assertStatus(400)->assertJsonPath('error', true);
    }

    public function test_leave_call_returns_participant_count_on_success(): void
    {
        $currentUser = User::factory()->make(['id' => 1]);

        $this->mock(IVoiceValidator::class)
            ->shouldReceive('validateLeave')
            ->andReturn(['error' => false, 'data' => ['group_id' => 10, 'user_id' => 1]]);

        $this->mock(IGroupService::class)
            ->shouldReceive('getGroupMemberIds')->with(10)->andReturn(collect([1, 2]));

        $this->mock(IUserService::class)
            ->shouldReceive('getCurrentUser')->andReturn($currentUser);

        $this->mock(ICacheService::class)
            ->shouldReceive('leaveCall')->with(10, 1)->andReturn(['userCount' => 1]);

        $response = $this->post('/voice/leave', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', false)
            ->assertJsonStructure(['data' => ['participants']]);
    }
}
