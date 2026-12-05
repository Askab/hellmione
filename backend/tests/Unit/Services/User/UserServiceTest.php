<?php

namespace Tests\Unit\Services\User;

use App\Models\User;
use App\Repositories\Interfaces\Common\ISettingsRepository;
use App\Repositories\Interfaces\User\IUserRepository;
use App\Services\Interfaces\Common\ICoverPictureService;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\User\UserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Mockery;
use Tests\TestCase;

class UserServiceTest extends TestCase
{
    private IUserRepository $repository;
    private IConfigService $configService;
    private IProfilePictureService $profilePictureService;
    private ICoverPictureService $coverPictureService;
    private ISettingsRepository $settingsRepository;
    private UserService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository            = Mockery::mock(IUserRepository::class);
        $this->configService         = Mockery::mock(IConfigService::class);
        $this->profilePictureService = Mockery::mock(IProfilePictureService::class);
        $this->coverPictureService   = Mockery::mock(ICoverPictureService::class);
        $this->settingsRepository    = Mockery::mock(ISettingsRepository::class);
        $this->service = new UserService(
            $this->repository,
            $this->configService,
            $this->profilePictureService,
            $this->coverPictureService,
            $this->settingsRepository
        );
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    /**
     * Build an auth-user mock that returns itself from load() and exposes
     * a real Eloquent attribute for $id.
     */
    private function makeAuthUser(int $id): User
    {
        /** @var User&\Mockery\MockInterface $user */
        $user = Mockery::mock(User::class)->makePartial();
        $user->id = $id;
        $user->name = "User {$id}";
        $user->shouldReceive('load')->andReturn($user);
        return $user;
    }

    // ── Basic delegation ─────────────────────────────────────────────────────

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAll')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAll());
    }

    public function test_get_all_paginate_delegates_to_repository(): void
    {
        $paginator = Mockery::mock(LengthAwarePaginator::class);
        $this->repository->shouldReceive('getAllPaginate')->with(['page' => 1], [])->once()->andReturn($paginator);

        $this->assertSame($paginator, $this->service->getAllPaginate(['page' => 1]));
    }

    public function test_get_by_id_delegates_to_repository(): void
    {
        $user = new User();
        $this->repository->shouldReceive('getById')->with(1)->once()->andReturn($user);

        $this->assertSame($user, $this->service->getById(1));
    }

    public function test_get_by_email_delegates_to_repository(): void
    {
        $user = new User();
        $this->repository->shouldReceive('getByEmail')->with('test@test.com')->once()->andReturn($user);

        $this->assertSame($user, $this->service->getByEmail('test@test.com'));
    }

    public function test_get_user_statuses_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getUserStatuses')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getUserStatuses());
    }

    // ── getCurrentUser ────────────────────────────────────────────────────────

    public function test_get_current_user_returns_authenticated_user_with_relations(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->shouldReceive('load')
            ->with(['profilePicture.border', 'coverPicture', 'settings', 'status'])
            ->once()
            ->andReturn($user);

        Auth::shouldReceive('user')->andReturn($user);

        $this->assertSame($user, $this->service->getCurrentUser());
    }

    // ── Friend operations ────────────────────────────────────────────────────

    public function test_get_users_friends_passes_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(3));

        $friends = collect([]);
        $this->repository->shouldReceive('getUsersFriends')->with(3)->once()->andReturn($friends);

        $this->assertSame($friends, $this->service->getUsersFriends());
    }

    public function test_get_users_pending_friend_requests_passes_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(3));

        $requests = collect([]);
        $this->repository->shouldReceive('getUsersPendingFriendRequests')->with(3)->once()->andReturn($requests);

        $this->assertSame($requests, $this->service->getUsersPendingFriendRequests());
    }

    public function test_send_friend_request_returns_false_when_receiver_not_found(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(1));
        $this->repository->shouldReceive('getByEmail')->with('unknown@test.com')->andReturn(null);

        $this->assertFalse($this->service->sendFriendRequest('unknown@test.com'));
    }

    public function test_send_friend_request_fires_websocket_event_on_success(): void
    {
        Event::fake();
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(1));

        $receiver = new User();
        $receiver->id = 2;
        $this->repository->shouldReceive('getByEmail')->with('friend@test.com')->andReturn($receiver);
        $this->repository->shouldReceive('sendFriendRequest')->with(1, 2)->andReturn(true);

        $this->assertTrue($this->service->sendFriendRequest('friend@test.com'));
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 1);
    }

    public function test_send_friend_request_by_id_fires_websocket_event_on_success(): void
    {
        Event::fake();
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(1));
        $this->repository->shouldReceive('sendFriendRequest')->with(1, 5)->andReturn(true);

        $this->assertTrue($this->service->sendFriendRequestById(5));
        Event::assertDispatched(\App\Events\PrivateWebsocket::class, 1);
    }

    public function test_accept_friend_request_delegates_with_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(2));
        $this->repository->shouldReceive('acceptFriendRequest')->with(2, 1)->andReturn(true);

        $this->assertTrue($this->service->acceptFriendRequest(1));
    }

    public function test_decline_friend_request_delegates_with_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(2));
        $this->repository->shouldReceive('declineFriendRequest')->with(2, 1)->andReturn(true);

        $this->assertTrue($this->service->declineFriendRequest(1));
    }

    public function test_cancel_friend_request_delegates_with_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(2));
        $this->repository->shouldReceive('cancelFriendRequest')->with(2, 3)->andReturn(true);

        $this->assertTrue($this->service->cancelFriendRequest(3));
    }

    public function test_remove_friend_delegates_with_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(2));
        $this->repository->shouldReceive('removeFriend')->with(2, 10)->andReturn(true);

        $this->assertTrue($this->service->removeFriend(10));
    }

    // ── Password operations ──────────────────────────────────────────────────

    public function test_update_password_returns_one_when_current_password_is_wrong(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->shouldReceive('getAttribute')->with('password')->andReturn('stored_hash');
        $user->shouldReceive('load')->andReturn($user);
        Auth::shouldReceive('user')->andReturn($user);

        Hash::shouldReceive('check')->with('wrong', 'stored_hash')->andReturn(false);

        $this->assertEquals(1, $this->service->updatePassword([
            'current_password'      => 'wrong',
            'new_password'          => 'newpass',
            'new_password_confirmation' => 'newpass',
        ]));
    }

    public function test_update_password_returns_two_when_new_password_same_as_current(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->shouldReceive('getAttribute')->with('password')->andReturn('stored_hash');
        $user->shouldReceive('load')->andReturn($user);
        Auth::shouldReceive('user')->andReturn($user);

        Hash::shouldReceive('check')->with('secret', 'stored_hash')->andReturn(true);

        $this->assertEquals(2, $this->service->updatePassword([
            'current_password'      => 'secret',
            'new_password'          => 'secret',
            'new_password_confirmation' => 'secret',
        ]));
    }

    public function test_update_password_returns_three_when_passwords_do_not_match(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->shouldReceive('getAttribute')->with('password')->andReturn('stored_hash');
        $user->shouldReceive('load')->andReturn($user);
        Auth::shouldReceive('user')->andReturn($user);

        Hash::shouldReceive('check')->with('secret', 'stored_hash')->andReturn(true);

        $this->assertEquals(3, $this->service->updatePassword([
            'current_password'      => 'secret',
            'new_password'          => 'newpass1',
            'new_password_confirmation' => 'newpass2',
        ]));
    }

    // ── create ───────────────────────────────────────────────────────────────

    public function test_create_sets_html_name_and_offline_status(): void
    {
        $this->configService->shouldReceive('getConfigValue')
            ->with('user.statuses.offline')
            ->andReturn(\App\Enums\UserStatusesEnum::OFFLINE->value);

        $this->configService->shouldReceive('getConfigValue')
            ->with('user.register.default_profile_picture_file_id')
            ->andReturn(1);

        $this->configService->shouldReceive('getConfigValue')
            ->with('user.register.default_cover_picture_file_id')
            ->andReturn(2);

        $user = Mockery::mock(User::class . '[sendEmailVerificationNotification]')->makePartial();
        $user->id = 1;
        $user->shouldReceive('sendEmailVerificationNotification')->once();

        $this->repository->shouldReceive('create')
            ->with(Mockery::on(fn ($d) => isset($d['html_name']) && isset($d['user_status_id'])))
            ->andReturn($user);

        $this->profilePictureService->shouldReceive('refresh')->once();
        $this->coverPictureService->shouldReceive('refresh')->once();
        $this->settingsRepository->shouldReceive('create')->once()->andReturn(null);

        $result = $this->service->create(['name' => 'John Doe', 'email' => 'john@test.com']);

        $this->assertSame($user, $result);
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->configService->shouldReceive('getConfigValue')
            ->with('user.statuses.offline')
            ->andReturn(1);

        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['name' => 'John', 'email' => 'john@test.com']));
    }

    // ── verify ───────────────────────────────────────────────────────────────

    public function test_verify_returns_false_when_email_already_verified(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->email = 'john@test.com';
        $user->shouldReceive('hasVerifiedEmail')->andReturn(true);
        $this->repository->shouldReceive('getById')->with(1)->andReturn($user);

        $this->assertFalse($this->service->verify(1, sha1('john@test.com')));
    }

    public function test_verify_marks_email_as_verified_when_hash_matches(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->email = 'john@test.com';
        $user->shouldReceive('hasVerifiedEmail')->andReturn(false);
        $user->shouldReceive('markEmailAsVerified')->once()->andReturn(true);
        $user->shouldReceive('save')->andReturn(true);
        $this->repository->shouldReceive('getById')->with(1)->andReturn($user);

        $this->assertTrue($this->service->verify(1, sha1('john@test.com')));
    }

    public function test_verify_returns_false_when_hash_does_not_match(): void
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->email = 'john@test.com';
        $user->shouldNotReceive('markEmailAsVerified');
        $this->repository->shouldReceive('getById')->with(1)->andReturn($user);

        $this->assertFalse($this->service->verify(1, sha1('someone-else@test.com')));
    }

    public function test_verify_returns_false_when_user_not_found(): void
    {
        $this->repository->shouldReceive('getById')->with(99)->andReturn(null);

        $this->assertFalse($this->service->verify(99, sha1('john@test.com')));
    }

    // ── updateSilent / delete ────────────────────────────────────────────────

    public function test_update_silent_delegates_to_repository(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['name' => 'X'])->andReturn(true);

        $this->assertTrue($this->service->updateSilent(1, ['name' => 'X']));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(1)->andReturn(true);

        $this->assertTrue($this->service->delete(1));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(1));
    }

    // ── setLastGroupId ───────────────────────────────────────────────────────

    public function test_set_last_group_id_delegates_with_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(5));
        $this->repository->shouldReceive('setLastGroupId')->with(5, 10)->andReturn(true);

        $this->assertTrue($this->service->setLastGroupId(10));
    }

    // ── getUsersFiles ────────────────────────────────────────────────────────

    public function test_get_users_files_passes_current_user_id(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(5));

        $files = new Collection();
        $this->repository->shouldReceive('getUsersFiles')->with(5)->once()->andReturn($files);

        $this->assertSame($files, $this->service->getUsersFiles());
    }

    // ── getMutualFriends ─────────────────────────────────────────────────────

    public function test_get_users_mutual_friends_passes_both_user_ids(): void
    {
        Auth::shouldReceive('user')->andReturn($this->makeAuthUser(1));

        $friends = new Collection();
        $this->repository->shouldReceive('getUsersMutualFriends')->with(1, 2)->once()->andReturn($friends);

        $this->assertSame($friends, $this->service->getUsersMutualFriends(2));
    }
}
