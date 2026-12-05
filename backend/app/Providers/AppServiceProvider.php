<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {

        /**
         * Rate limiter
         * https://laravel.com/docs/12.x/routing#rate-limiting
         */
        RateLimiter::for('login.auth', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });
        
        /**
         * Load migrations
         */
        $paths = config('migrations.paths');
        $this->loadMigrationsFrom($paths);
    }
}
