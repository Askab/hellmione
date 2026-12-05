<?php

namespace App\Providers;

use App\Validators\Auth\AuthValidator;
use App\Validators\Interfaces\Auth\IAuthValidator;
use Illuminate\Support\ServiceProvider;

class AuthServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IAuthValidator::class, AuthValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
