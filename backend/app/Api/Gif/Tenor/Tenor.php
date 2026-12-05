<?php

namespace App\Api\Tenor;

use App\Api\Gif\Interfaces\IGifProvider;

use Illuminate\Support\Collection;

class Tenor implements IGifProvider
{
    public function popular($limit = 50): Collection
    {
        /**
         * TODO: Popular Tenor
         */
        return collect([]);
    }

    public function search($query, $limit = 50): Collection
    {
        /**
         * TODO: Search Tenor
         */
        return collect([]);
    }
}