<?php

namespace App\Providers;

use App\Repositories\Interfaces\Message\IGroupRepository;
use App\Repositories\Message\GroupRepository;
use App\Services\Interfaces\Message\IGroupManagementService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Message\GroupManagementService;
use App\Services\Message\GroupService;
use App\Validators\Interfaces\Message\IGroupValidator;
use App\Validators\Message\GroupValidator;
use Illuminate\Support\ServiceProvider;

class GroupServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IGroupRepository::class, GroupRepository::class);

        $this->app->singleton(IGroupService::class, GroupService::class);
        $this->app->singleton(IGroupManagementService::class, GroupManagementService::class);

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
