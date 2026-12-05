<?php

namespace App\Services\Common;

use App\Services\Interfaces\Common\ICacheService;
use Illuminate\Support\Facades\Cache;

/**
 * Thin wrapper around the cache, so services can depend on an interface.
 */
class CacheService implements ICacheService
{
    public function get(\UnitEnum|array|string $key, mixed $default = null): mixed
    {
        return Cache::get($key, $default);
    }

    public function put(
        \UnitEnum|array|string $key,
        mixed $value,
        \DateTimeInterface|\DateInterval|int|null $ttl): bool
    {
        return Cache::put($key, $value, $ttl);
    }

    public function forget(\UnitEnum|string $key): bool
    {
        return Cache::forget($key);
    }

    public function clear(): bool
    {
        return Cache::flush();
    }
}
