<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * A user in the Friends window: the member card plus the personal message and, for requests,
 * when it was sent.
 */
class FriendResource extends UserSummaryResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'status_text' => (string) ($this->status_text ?? ''),
            'requested_at' => $this->requested_at ? Carbon::parse($this->requested_at)->toIso8601String() : null,
        ];
    }
}
