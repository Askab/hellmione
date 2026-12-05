<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Customize\IProfilePictureBorderRepository;
use App\Repositories\Customize\ProfilePictureBorderRepository;

use App\Services\Interfaces\Customize\IProfilePictureBorderService;
use App\Services\Customize\ProfilePictureBorderService;

use App\Validators\Interfaces\Customize\IProfilePictureBorderValidator;
use App\Validators\Customize\ProfilePictureBorderValidator;

class ProfilePictureBorderServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IProfilePictureBorderRepository::class, ProfilePictureBorderRepository::class);

        $this->app->singleton(IProfilePictureBorderService::class, ProfilePictureBorderService::class);

        $this->app->singleton(IProfilePictureBorderValidator::class, ProfilePictureBorderValidator::class);

        //$this->app->singleton(IProfilePictureBorderServiceProxy::class, ProfilePictureBorderServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
