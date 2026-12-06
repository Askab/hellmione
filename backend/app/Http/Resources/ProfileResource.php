<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The current user's profile for the SPA. Expects the IProfileService::RELATIONS loaded.
 *
 * @mixin User
 */
class ProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $border = $this->profilePicture?->border;

        return [
            'id' => $this->id,
            'name' => $this->name,
            // Legacy rows may contain unsanitized HTML, so sanitize on the way out too
            'html_name' => app(IHtmlSanitizerService::class)->sanitizeInline($this->html_name ?? e($this->name)),
            'email' => $this->email,
            'title' => $this->title,
            'status_text' => $this->status_text,
            'status_id' => (int) $this->user_status_id,
            // What the user chose (e.g. Invisible, which others see as Offline)
            'preferred_status_id' => (int) $this->user_preferred_status_id,
            'avatar_url' => FileUrl::for($this->profilePicture?->file_id),
            'cover_url' => FileUrl::for($this->coverPicture?->file_id),
            'nameplate_url' => FileUrl::for($this->nameplate?->file_id),
            'border' => $border ? new ProfilePictureBorderResource($border) : null,
        ];
    }
}
