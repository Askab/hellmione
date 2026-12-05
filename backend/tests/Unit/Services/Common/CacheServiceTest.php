<?php

namespace Tests\Unit\Services\Common;

use App\Models\User;
use App\Services\Common\CacheService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Support\Facades\Cache;
use Mockery;
use Tests\TestCase;

class CacheServiceTest extends TestCase
{
    private IUserService $userService;
    private CacheService $service;

    protected function setUp(): void
    {
        parent::setUp();
        config(['cache.default' => 'array']);
        Cache::flush();

        $this->userService = Mockery::mock(IUserService::class);
        $this->service = new CacheService($this->userService);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function makeUser(int $id): User
    {
        $user = new User();
        $user->id = $id;
        return $user;
    }

    public function test_join_call_first_user_stores_start_time_and_returns_count(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(42));

        $result = $this->service->joinCall(1);

        $this->assertEquals(1, $result['userCount']);
        $this->assertNotEquals(0, $result['startTime']);
        $this->assertEquals([42], Cache::get('room_users_1'));
    }

    public function test_join_call_subsequent_user_keeps_existing_start_time(): void
    {
        Cache::put('room_users_1', [10]);
        Cache::put('room_start_time_1', 9999000);

        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(42));

        $result = $this->service->joinCall(1);

        $this->assertEquals(2, $result['userCount']);
        $this->assertEquals(9999000, $result['startTime']);
    }

    public function test_join_call_does_not_add_user_twice(): void
    {
        Cache::put('room_users_1', [42]);
        Cache::put('room_start_time_1', 9999000);

        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(42));

        $result = $this->service->joinCall(1);

        $this->assertEquals(1, $result['userCount']);
    }

    public function test_leave_call_removes_user_and_returns_remaining_count(): void
    {
        Cache::put('room_users_5', [10, 42, 99]);

        $result = $this->service->leaveCall(5, 42);

        $this->assertEquals(2, $result['userCount']);
        $this->assertNotContains(42, Cache::get('room_users_5'));
    }

    public function test_leave_call_clears_both_cache_keys_when_last_user_leaves(): void
    {
        Cache::put('room_users_5', [42]);
        Cache::put('room_start_time_5', 9999000);

        $this->service->leaveCall(5, 42);

        $this->assertNull(Cache::get('room_users_5'));
        $this->assertNull(Cache::get('room_start_time_5'));
    }

    public function test_get_users_in_call_returns_cached_user_list(): void
    {
        Cache::put('room_users_3', [1, 2, 3]);

        $this->assertEquals([1, 2, 3], $this->service->getUsersInCall(3));
    }

    public function test_get_users_in_call_returns_empty_array_when_no_call_exists(): void
    {
        $this->assertEquals([], $this->service->getUsersInCall(99));
    }

    public function test_check_if_user_is_in_call_returns_matching_group_id(): void
    {
        Cache::put('room_users_3', [10, 42, 99]);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(42));

        $this->assertEquals(3, $this->service->checkIfUserIsInCall([1, 2, 3]));
    }

    public function test_check_if_user_is_in_call_returns_zero_when_user_not_in_any_group(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(42));

        $this->assertEquals(0, $this->service->checkIfUserIsInCall([1, 2, 3]));
    }

    public function test_clear_flushes_all_cache(): void
    {
        Cache::put('room_users_1', [42]);
        Cache::put('some_key', 'some_value');

        $this->service->clear();

        $this->assertNull(Cache::get('room_users_1'));
        $this->assertNull(Cache::get('some_key'));
    }
}
