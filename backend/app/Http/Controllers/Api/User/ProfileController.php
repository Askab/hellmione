<?php

namespace App\Http\Controllers\Api\User;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProfileResource;
use App\Services\Interfaces\User\IProfileService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\User\IUserValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function __construct(
        protected IProfileService $profileService,
        protected IUserService $userService,
        protected IUserValidator $validator
    ) {}

    public function show(Request $request): ProfileResource
    {
        return $this->profile($request);
    }

    public function update(Request $request): ProfileResource
    {
        $data = $this->validator->validateProfile($request);

        abort_unless($this->profileService->updateProfile($request->user()->id, $data), 500);

        return $this->profile($request);
    }

    public function updateAvatar(Request $request): ProfileResource
    {
        $data = $this->validator->validateImageUpload($request);

        abort_unless($this->profileService->setProfilePicture($request->user()->id, $data['image']), 500);

        return $this->profile($request);
    }

    public function updateCover(Request $request): ProfileResource
    {
        $data = $this->validator->validateImageUpload($request);

        abort_unless($this->profileService->setCoverPicture($request->user()->id, $data['image']), 500);

        return $this->profile($request);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $data = $this->validator->validatePasswordChange($request);

        // UserService::updatePassword() result codes
        $result = $this->userService->updatePassword([
            'current_password' => $data['current_password'],
            'new_password' => $data['password'],
            'new_password_confirmation' => $data['password'],
        ]);

        match ($result) {
            0 => null,
            1 => throw ValidationException::withMessages(['current_password' => __('auth.password')]),
            2 => throw ValidationException::withMessages(['password' => __('auth.password-same-as-current')]),
            default => abort(500),
        };

        return response()->json(['message' => __('auth.password-changed')]);
    }

    private function profile(Request $request): ProfileResource
    {
        $user = $this->profileService->getProfile($request->user()->id);

        abort_if($user === null, 404);

        return new ProfileResource($user);
    }
}
