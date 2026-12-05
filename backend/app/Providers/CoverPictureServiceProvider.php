<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Common\ICoverPictureRepository;
use App\Repositories\Common\CoverPictureRepository;

use App\Services\Interfaces\Common\ICoverPictureService;
use App\Services\Common\CoverPictureService;

use App\Validators\Interfaces\Common\ICoverPictureValidator;
use App\Validators\Common\CoverPictureValidator;

class CoverPictureServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(ICoverPictureRepository::class, CoverPictureRepository::class);

        $this->app->singleton(ICoverPictureService::class, CoverPictureService::class);

        $this->app->singleton(ICoverPictureValidator::class, CoverPictureValidator::class);

        //$this->app->singleton(ICoverPictureServiceProxy::class, CoverPictureServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
