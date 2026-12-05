<?php

namespace App\Providers;

use App\Api\Gif\Interfaces\IGifProvider;
use App\Api\Gif\Klipy\Klipy;
use App\Api\Tenor\Tenor;
use Illuminate\Support\ServiceProvider;

class ApiProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IGifProvider::class, Klipy::class);
        //$this->app->singleton(IGifProvider::class, Tenor::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
