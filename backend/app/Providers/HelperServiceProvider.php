<?php

namespace App\Providers;

use App\Services\Common\ConfigService;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Common\HtmlSanitizerService;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Support\ServiceProvider;

class HelperServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IConfigService::class, ConfigService::class);
        $this->app->singleton(IValidatorHelper::class, ValidatorHelper::class);
        $this->app->singleton(IHtmlSanitizerService::class, HtmlSanitizerService::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
