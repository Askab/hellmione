<?php

namespace App\Providers;

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\ServiceProvider;

class BroadcastServiceProvider extends ServiceProvider
{
    /**
     * Bootstrap any application services.
     *
     * @return void
     */
    public function boot()
    {
        // Ez regisztrálja a /broadcasting/auth útvonalat
        // A 'web' middleware biztosítja a session-t és a CSRF védelmet
        Broadcast::routes(['middleware' => ['web', 'auth']]);

        // Ez tölti be a szabályokat a channels.php-ból
        require base_path('routes/channels.php');
    }
}