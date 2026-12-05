<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Customize\INameplateRepository;
use App\Repositories\Customize\NameplateRepository;

use App\Services\Interfaces\Customize\INameplateService;
use App\Services\Customize\NameplateService;

use App\Validators\Interfaces\Customize\INameplateValidator;
use App\Validators\Customize\NameplateValidator;

class NameplateServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(INameplateRepository::class, NameplateRepository::class);

        $this->app->singleton(INameplateService::class, NameplateService::class);

        $this->app->singleton(INameplateValidator::class, NameplateValidator::class);

        //$this->app->singleton(INameplateServiceProxy::class, NameplateServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
