<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\Interfaces\Message\IGroupRepository;
use App\Repositories\Message\GroupRepository;

use App\Services\Interfaces\Message\IGroupService;
use App\Services\Message\GroupService;

use App\Validators\Interfaces\Message\IGroupValidator;
use App\Validators\Message\GroupValidator;

class GroupServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IGroupRepository::class, GroupRepository::class);

        $this->app->singleton(IGroupService::class, GroupService::class);

        $this->app->singleton(IGroupValidator::class, GroupValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
