<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Emoji\ICustomEmojiRepository;
use App\Repositories\Emoji\CustomEmojiRepository;

use App\Services\Interfaces\Emoji\ICustomEmojiService;
use App\Services\Emoji\CustomEmojiService;

use App\Validators\Interfaces\Emoji\ICustomEmojiValidator;
use App\Validators\Emoji\CustomEmojiValidator;

class CustomEmojiServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(ICustomEmojiRepository::class, CustomEmojiRepository::class);

        $this->app->singleton(ICustomEmojiService::class, CustomEmojiService::class);

        $this->app->singleton(ICustomEmojiValidator::class, CustomEmojiValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
