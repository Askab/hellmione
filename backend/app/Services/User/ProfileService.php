<?php

namespace App\Services\User;

use App\Models\User;
use App\Services\Interfaces\Common\ICoverPictureService;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\User\IProfileService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Http\UploadedFile;

/**
 * Profile logic for the /api endpoints. Kept out of UserService, because
 * FileService depends on UserService (a FileService dependency there would be circular).
 */
class ProfileService implements IProfileService
{
    public function __construct(
        protected IUserService $userService,
        protected IFileService $fileService,
        protected IProfilePictureService $profilePictureService,
        protected ICoverPictureService $coverPictureService,
        protected IHtmlSanitizerService $sanitizer,
    ) {}

    public function getProfile(int $userId): ?User
    {

        return $this->userService->getById($userId)?->load(self::RELATIONS);
    }

    public function updateProfile(int $userId, array $data): bool
    {

        $user = $this->getProfile($userId);

        if ($user === null) {
            return false;
        }

        $payload = [
            'name' => $this->sanitizer->sanitizeInline($data['name']),
            'title' => $data['title'] ?? null,
            'status_text' => $data['status_text'] ?? null,
            'profile_picture_border_id' => (int) ($data['profile_picture_border_id'] ?? 0),
        ];

        // UserService::update() resets the cover picture when no id is given
        $coverFileId = (int) ($user->coverPicture?->file_id ?? 0);

        if ($coverFileId > 0) {
            $payload['cover_picture_id'] = $coverFileId;
        }

        return $this->userService->update($userId, $payload);
    }

    public function setProfilePicture(int $userId, UploadedFile $image): bool
    {

        $file = $this->fileService->upload($image);

        if ($file === null) {
            return false;
        }

        $borderId = (int) ($this->getProfile($userId)?->profilePicture?->profile_picture_border_id ?? 0);

        return $this->profilePictureService->refresh([
            'file_id' => $file->id,
            'profile_pictureable_id' => $userId,
            'profile_pictureable_type' => User::class,
            'profile_picture_border_id' => $borderId,
        ]);
    }

    public function setCoverPicture(int $userId, UploadedFile $image): bool
    {

        $file = $this->fileService->upload($image);

        if ($file === null) {
            return false;
        }

        return $this->coverPictureService->refresh([
            'file_id' => $file->id,
            'cover_pictureable_id' => $userId,
            'cover_pictureable_type' => User::class,
        ]);
    }
}
