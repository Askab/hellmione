<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Public view of another user (message author, group member). Never contains the email.
 * Expects `profilePicture.border` and `nameplate` loaded (missing relations become null).
 *
 * @mixin User
 */
class UserSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $picture = $this->relationLoaded('profilePicture') ? $this->profilePicture : null;
        $nameplate = $this->relationLoaded('nameplate') ? $this->nameplate : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'html_name' => app(IHtmlSanitizerService::class)->sanitizeInline($this->html_name ?? e($this->name)),
            'title' => $this->title,
            'status_id' => (int) $this->user_status_id,
            'avatar_url' => FileUrl::for($picture?->file_id),
            'border' => $picture?->relationLoaded('border') && $picture->border
                ? new ProfilePictureBorderResource($picture->border)
                : null,
            'nameplate_url' => FileUrl::for($nameplate?->file_id),
        ];
    }
}
