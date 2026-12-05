<?php

namespace App\Providers;

use App\Validators\Interfaces\Voice\IVoiceValidator;
use App\Validators\Voice\VoiceValidator;

use Illuminate\Support\ServiceProvider;

class VoiceServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IVoiceValidator::class, VoiceValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
