<?php

namespace App\Http\Resources;

use App\Models\Group;
use Illuminate\Http\Request;

/**
 * A group with its members (the open conversation).
 *
 * @mixin Group
 */
class GroupResource extends GroupSummaryResource
{
    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'description' => $this->description,
            'members' => UserSummaryResource::collection($this->members),
        ];
    }
}
