<?php

namespace App\Providers;

use App\Validators\Auth\AuthValidator;
use App\Validators\Interfaces\Auth\IAuthValidator;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AuthServiceProvider extends ServiceProvider
{
    /**
     * Register services.
     */
    public function register(): void
    {
        $this->app->singleton(IAuthValidator::class, AuthValidator::class);
    }

    /**
     * Bootstrap services.
     */
    public function boot(): void
    {
        // Password rules for register, reset and change (shown in the SPA's requirements list)
        Password::defaults(fn () => Password::min(8)->mixedCase()->numbers()->symbols());

        // Links in auth emails open the React SPA, which then calls the /api endpoints.
        ResetPassword::createUrlUsing(function ($user, string $token): string {
            return $this->frontendUrl('/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]));
        });

        VerifyEmail::createUrlUsing(function ($notifiable): string {
            $id = $notifiable->getKey();
            $hash = sha1($notifiable->getEmailForVerification());

            // Relative signature, so it stays valid when the SPA calls the API through a proxy
            $signedPath = URL::temporarySignedRoute(
                'api.verification.verify',
                now()->addMinutes(Config::get('auth.verification.expire', 60)),
                ['id' => $id, 'hash' => $hash],
                absolute: false,
            );

            $query = parse_url($signedPath, PHP_URL_QUERY);

            return $this->frontendUrl("/verify-email/{$id}/{$hash}?{$query}");
        });
    }

    private function frontendUrl(string $path): string
    {
        return rtrim(Config::get('app.frontend_url'), '/').$path;
    }
}
