<?php

namespace App\Services\Interfaces\File;

use App\Models\File;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;

interface IFileService
{
    public function getAll(): Collection;

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator;

    public function getById(int $id): ?File;

    public function create(array $data): ?File;

    public function store(UploadedFile $file, string $customPath = ''): array;

    /**
     * Stores an uploaded file for the current user and creates its File record.
     * Returns null if the file could not be moved or saved.
     */
    /**
     * Stores the file for the current user and creates its File record (`$attributes`
     * are extra columns, e.g. original_name, mime, is_attachment).
     */
    public function upload(UploadedFile $file, array $attributes = []): ?File;

    public function update(int $id, array $data): bool;

    public function delete(int $id): bool;

    public function getFullFilePathForWriting(string $filename): string;

    public function getFullFilePathForReading(File $fileModel): string;

    /**
     * Who may open a file: attachments of sent messages only the members of those groups,
     * unsent attachments only their uploader; other files (avatars, emoticons…) every user.
     */
    public function canView(File $file, int $userId): bool;

    /**
     * Deletes attachments that were uploaded but never sent (older than the configured TTL).
     * Returns how many were deleted.
     */
    public function prunePendingAttachments(): int;
}
