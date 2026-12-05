<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(
        protected IUserService $userService,
        protected IConfigService $configService
    ) {}

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => __('auth.failed'),
            ]);
        }

        // Prevent session fixation
        $request->session()->regenerate();

        $this->userService->handleAuthStatus(true);

        return response()->json($this->userPayload($request));
    }

    public function logout(Request $request): JsonResponse
    {
        $this->userService->handleAuthStatus(false);

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(null, 204);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->userPayload($request));
    }

    /**
     * Public auth settings the SPA needs before login.
     */
    public function config(): JsonResponse
    {
        return response()->json([
            'registration_enabled' => $this->isRegistrationEnabled(),
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        if (! $this->isRegistrationEnabled()) {
            return response()->json(['message' => __('auth.register-disabled')], 403);
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'string', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'max:150', 'confirmed', Password::defaults()],
        ]);

        $user = $this->userService->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
        ]);

        abort_if($user === null, 500);

        return response()->json(['message' => __('auth.registered')], 201);
    }

    /**
     * The route is protected by the `signed` middleware; the hash is checked in the service.
     */
    public function verifyEmail(int $id, string $hash): JsonResponse
    {
        if (! $this->userService->verify($id, $hash)) {
            return response()->json(['message' => __('auth.email-verify-failed')], 422);
        }

        return response()->json(['message' => __('auth.email-verified')]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'string', 'email', 'max:150'],
        ]);

        // Same response whether or not the account exists, to avoid email enumeration
        $this->userService->sendResetPasswordEmail($request);

        return response()->json(['message' => __('auth.reset-link-sent')]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email', 'max:150'],
            'password' => ['required', 'string', 'max:150', 'confirmed', Password::defaults()],
        ]);

        if (! $this->userService->resetPassword($request, $data['token'])) {
            throw ValidationException::withMessages([
                'email' => __('passwords.token'),
            ]);
        }

        return response()->json(['message' => __('passwords.reset')]);
    }

    private function isRegistrationEnabled(): bool
    {
        return (bool) $this->configService->getConfigValue('user.register.is_active');
    }

    /**
     * Only expose the fields the SPA needs – never the full model.
     */
    private function userPayload(Request $request): array
    {
        return $request->user()->only(['id', 'name', 'email']);
    }
}
