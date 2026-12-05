<?php

namespace App\Http\Resources;

use App\Models\ProfilePictureBorder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ProfilePictureBorder
 */
class ProfilePictureBorderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'author' => $this->author,
            'url' => FileUrl::for($this->file_id),
        ];
    }
}
