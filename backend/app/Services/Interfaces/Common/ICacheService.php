<?php

namespace App\Services\Interfaces\Common;

interface ICacheService
{
    public function get(\UnitEnum|array|string $key, mixed $default = null) : mixed;

    public function put(
        \UnitEnum|array|string $key, 
        mixed $value, 
        \DateTimeInterface|\DateInterval|int|null $ttl) : bool;

    public function joinCall($groupId) : array;

    public function leaveCall(int $groupId, int $userId) : array;

    public function getUsersInCall($groupId) : array;

    public function checkIfUserIsInCall(array $groupIds) : int;

    public function clear();
}