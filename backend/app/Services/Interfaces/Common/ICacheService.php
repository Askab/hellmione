<?php

namespace App\Services\Interfaces\Common;

interface ICacheService
{
    public function get(\UnitEnum|array|string $key, mixed $default = null): mixed;

    public function put(
        \UnitEnum|array|string $key,
        mixed $value,
        \DateTimeInterface|\DateInterval|int|null $ttl): bool;

    public function forget(\UnitEnum|string $key): bool;

    public function clear(): bool;
}
