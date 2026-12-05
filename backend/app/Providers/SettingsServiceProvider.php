<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Common\ISettingsRepository;
use App\Repositories\Common\SettingsRepository;

use App\Services\Interfaces\Common\ISettingsService;
use App\Services\Common\SettingsService;

use App\Validators\Interfaces\Common\ISettingsValidator;
use App\Validators\Common\SettingsValidator;

class SettingsServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(ISettingsRepository::class, SettingsRepository::class);

        $this->app->singleton(ISettingsService::class, SettingsService::class);

        $this->app->singleton(ISettingsValidator::class, SettingsValidator::class);

        //$this->app->singleton(ISettingsServiceProxy::class, SettingsServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
