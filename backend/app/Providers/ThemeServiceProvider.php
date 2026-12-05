<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Customize\IThemeRepository;
use App\Repositories\Customize\ThemeRepository;

use App\Services\Interfaces\Customize\IThemeService;
use App\Services\Customize\ThemeService;

use App\Validators\Interfaces\Customize\IThemeValidator;
use App\Validators\Customize\ThemeValidator;

class ThemeServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IThemeRepository::class, ThemeRepository::class);

        $this->app->singleton(IThemeService::class, ThemeService::class);

        $this->app->singleton(IThemeValidator::class, ThemeValidator::class);

        //$this->app->singleton(IThemeServiceProxy::class, ThemeServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
