<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Emoji\IGifRepository;
use App\Repositories\Emoji\GifRepository;

use App\Services\Interfaces\Emoji\IGifService;
use App\Services\Emoji\GifService;

use App\Validators\Interfaces\Emoji\IGifValidator;
use App\Validators\Emoji\GifValidator;

class GifServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IGifRepository::class, GifRepository::class);

        $this->app->singleton(IGifService::class, GifService::class);

        $this->app->singleton(IGifValidator::class, GifValidator::class);

        //$this->app->singleton(IGifServiceProxy::class, GifServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
