<?php

namespace App\Providers;

use App\Console\Commands\ApplyCrudPattern\FileCreator;
use App\Console\Commands\ApplyCrudPattern\Interfaces\IFileCreator;

use Illuminate\Support\ServiceProvider;

class CommandServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IFileCreator::class, FileCreator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
