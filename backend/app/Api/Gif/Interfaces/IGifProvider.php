<?php

namespace App\Api\Gif\Interfaces;

use Illuminate\Support\Collection;

interface IGifProvider
{
    public function popular() : Collection;

    public function search(string $query) : Collection;
}