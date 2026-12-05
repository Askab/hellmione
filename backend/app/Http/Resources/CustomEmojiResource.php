<?php

namespace App\Http\Resources;

use App\Models\CustomEmoji;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CustomEmoji
 */
class CustomEmojiResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'url' => FileUrl::for($this->file_id),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
