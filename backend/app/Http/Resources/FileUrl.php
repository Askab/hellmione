<?php

namespace App\Http\Resources;

/**
 * Builds the SPA-facing URL of a stored file (served by Api\File\FileController).
 */
final class FileUrl
{
    public static function for(?int $fileId): ?string
    {
        return ($fileId ?? 0) > 0
            ? route('api.files.show', ['id' => $fileId], absolute: false)
            : null;
    }
}
