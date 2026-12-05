<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Emoji\IMessageReactionRepository;
use App\Repositories\Emoji\MessageReactionRepository;

use App\Services\Interfaces\Emoji\IMessageReactionService;
use App\Services\Emoji\MessageReactionService;

use App\Validators\Interfaces\Emoji\IMessageReactionValidator;
use App\Validators\Emoji\MessageReactionValidator;

class MessageReactionServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IMessageReactionRepository::class, MessageReactionRepository::class);

        $this->app->singleton(IMessageReactionService::class, MessageReactionService::class);

        $this->app->singleton(IMessageReactionValidator::class, MessageReactionValidator::class);

        //$this->app->singleton(IMessageReactionServiceProxy::class, MessageReactionServiceProxy::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
