<?php

namespace App\Api\Tenor;

use App\Api\Gif\Interfaces\IGifProvider;

/**
 * Placeholder: Tenor is not used (see ApiProvider); Klipy is.
 */
class Tenor implements IGifProvider
{
    public function trending(int $page = 1, ?int $perPage = null): array
    {
        return ['items' => [], 'has_next' => false];
    }

    public function search(string $query, int $page = 1, ?int $perPage = null): array
    {
        return ['items' => [], 'has_next' => false];
    }
}
