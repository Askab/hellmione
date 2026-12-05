<?php

use App\Http\Middleware\Localization;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        channels: __DIR__ . '/../routes/channels.php',
        health: '/up',
        using: function () {
            Route::middleware('api')
                ->prefix('api')
                ->group(base_path('routes/api.php'));

            Route::middleware('web')
                ->group(base_path('routes/app/auth.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/common.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/emoji.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/file.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/gif.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/group.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/message.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/settings.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/user.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:100,1',
                Localization::class,
            ])
                ->group(base_path('routes/app/theme.php'));

            Route::middleware([
                'web',
                'auth',
                'throttle:1000,1',
                Localization::class,
            ])
                ->group(base_path('routes/socket.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();
