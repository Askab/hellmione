<?php

namespace App\Http\Resources;

use App\Enums\FileKindEnum;
use App\Models\File;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A file attached to a message (or uploaded to be sent).
 *
 * @mixin File
 */
class AttachmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => self::displayName($this->resource),
            'ext' => strtolower((string) $this->ext),
            'kind' => FileKindEnum::fromExtension($this->ext)->value,
            'mime' => $this->mime,
            // Stored in KB (FileService::store)
            'size' => (int) round(((float) $this->size) * 1024),
            'url' => FileUrl::for($this->id),
        ];
    }

    /**
     * The original file name; older files only have the stored name ("name_1712345678.ext").
     */
    public static function displayName(File $file): string
    {
        if ($file->original_name) {
            return $file->original_name;
        }

        return preg_replace('/_\d{9,}(?=\.[^.]+$)/', '', basename((string) $file->name));
    }
}
