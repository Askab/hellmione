<?php

namespace App\Http\Resources;

use App\Models\Theme;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Theme with its settings decoded. `themes.data` holds `{ name, is-system, data: {...} }`;
 * only the inner settings object is exposed as `data`.
 *
 * @mixin Theme
 */
class ThemeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $raw = $this->data;
        $decoded = is_array($raw) ? $raw : (json_decode($raw ?? '{}', true) ?: []);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'is_system' => (bool) $this->is_system,
            'data' => $decoded['data'] ?? $decoded,
        ];
    }
}
