<?php

namespace App\Services\Interfaces\User;

use App\Models\User;
use Illuminate\Http\UploadedFile;

interface IProfileService {

    /**
     * Relations the profile needs (pictures, border, nameplate, status).
     */
    public const RELATIONS = ['profilePicture.border', 'coverPicture', 'nameplate', 'status'];

    /**
     * Returns the user with the profile relations loaded, or null if not found.
     */
    public function getProfile(int $userId) : User|null;

    /**
     * Updates name (sanitized inline HTML), title, status text and profile picture border.
     * Keeps the current profile and cover pictures.
     */
    public function updateProfile(int $userId, array $data) : bool;

    /**
     * Uploads the image through the FileService and sets it as profile picture,
     * keeping the selected border.
     */
    public function setProfilePicture(int $userId, UploadedFile $image) : bool;

    /**
     * Uploads the image through the FileService and sets it as cover picture.
     */
    public function setCoverPicture(int $userId, UploadedFile $image) : bool;
}
