<?php

namespace App\Providers;

use App\Repositories\Interfaces\User\IFriendRepository;
use App\Repositories\Interfaces\User\IUserRepository;
use App\Repositories\User\FriendRepository;
use App\Repositories\User\UserRepository;
use App\Services\Interfaces\User\IFriendService;
use App\Services\Interfaces\User\IPresenceService;
use App\Services\Interfaces\User\IProfileService;
use App\Services\Interfaces\User\IUserService;
use App\Services\User\FriendService;
use App\Services\User\PresenceService;
use App\Services\User\ProfileService;
use App\Services\User\UserService;
use App\Validators\Interfaces\User\IFriendValidator;
use App\Validators\Interfaces\User\IUserValidator;
use App\Validators\User\FriendValidator;
use App\Validators\User\UserValidator;
use Illuminate\Support\ServiceProvider;

class UserServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IUserRepository::class, UserRepository::class);

        $this->app->singleton(IUserService::class, UserService::class);

        $this->app->singleton(IFriendRepository::class, FriendRepository::class);
        $this->app->singleton(IFriendService::class, FriendService::class);
        $this->app->singleton(IFriendValidator::class, FriendValidator::class);
        $this->app->singleton(IPresenceService::class, PresenceService::class);

        $this->app->singleton(IProfileService::class, ProfileService::class);

        $this->app->singleton(IUserValidator::class, UserValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
