<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Common\IProfilePictureRepository;
use App\Repositories\Common\ProfilePictureRepository;

use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Common\ProfilePictureService;

use App\Validators\Interfaces\Common\IProfilePictureValidator;
use App\Validators\Common\ProfilePictureValidator;

class ProfilePictureServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IProfilePictureRepository::class, ProfilePictureRepository::class);

        $this->app->singleton(IProfilePictureService::class, ProfilePictureService::class);

        $this->app->singleton(IProfilePictureValidator::class, ProfilePictureValidator::class);

        //$this->app->singleton(IProfilePictureServiceProxy::class, ProfilePictureServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
