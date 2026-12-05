<?php

namespace App\Providers;

use App\Services\Interfaces\Voice\ICallService;
use App\Services\Voice\CallService;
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
        $this->app->singleton(ICallService::class, CallService::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
