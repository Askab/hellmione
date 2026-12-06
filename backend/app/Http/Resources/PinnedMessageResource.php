<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;

/**
 * A message in the pinned list: the message plus who pinned it and when.
 * Expects the extra attributes of IMessageRepository::getPinnedForUser().
 */
class PinnedMessageResource extends MessageResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'pinned_by' => $this->pinned_by_id ? ['id' => (int) $this->pinned_by_id, 'name' => $this->pinned_by_name] : null,
            'pinned_at' => $this->pinned_at ? Carbon::parse($this->pinned_at)->toIso8601String() : null,
        ];
    }
}
