<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use App\Repositories\File\FileRepository;
use App\Repositories\Interfaces\File\IFileRepository;

use App\Services\File\FileService;
use App\Services\Interfaces\File\IFileService;

use App\Validators\File\FileValidator;
use App\Validators\Interfaces\File\IFileValidator;

class FileServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IFileService::class, FileService::class);
        $this->app->singleton(IFileRepository::class, FileRepository::class);
        $this->app->singleton(IFileValidator::class, FileValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        //
    }
}
