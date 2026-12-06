<?php

namespace App\Http\Resources;

use App\Enums\FileKindEnum;
use App\Models\File;
use App\Services\Message\GroupFileCursor;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A file in a group's file list. Expects the extra columns of
 * IMessageRepository::getGroupFilesForUser() (link_id, sort_value, message_id, sent_at, author_*).
 *
 * @mixin File
 */
class GroupFileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            // Paging position in the current sort order (send it back as `cursor`)
            'cursor' => GroupFileCursor::encode($this->sort_value, (int) $this->link_id),
            'name' => AttachmentResource::displayName($this->resource),
            'ext' => strtolower((string) $this->ext),
            'kind' => FileKindEnum::fromExtension($this->ext)->value,
            'size' => (int) round(((float) $this->size) * 1024),
            'url' => FileUrl::for($this->id),
            'message_id' => (int) $this->message_id,
            'uploaded_at' => $this->sent_at ? Carbon::parse($this->sent_at)->toIso8601String() : null,
            'uploader' => $this->author_id ? ['id' => (int) $this->author_id, 'name' => $this->author_name] : null,
        ];
    }
}
