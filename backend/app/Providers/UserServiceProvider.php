<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\User\IUserRepository;
use App\Repositories\User\UserRepository;

use App\Services\Interfaces\User\IUserService;
use App\Services\User\UserService;
use App\Services\Interfaces\User\IProfileService;
use App\Services\User\ProfileService;

use App\Validators\Interfaces\User\IUserValidator;
use App\Validators\User\UserValidator;

class UserServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IUserRepository::class, UserRepository::class);

        $this->app->singleton(IUserService::class, UserService::class);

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
