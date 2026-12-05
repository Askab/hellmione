<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Message\IMessageRepository;
use App\Repositories\Message\MessageRepository;

use App\Services\Interfaces\Message\IMessageService;
use App\Services\Message\MessageService;

use App\Validators\Interfaces\Message\IMessageValidator;
use App\Validators\Message\MessageValidator;

class MessageServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IMessageRepository::class, MessageRepository::class);

        $this->app->singleton(IMessageService::class, MessageService::class);

        $this->app->singleton(IMessageValidator::class, MessageValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
