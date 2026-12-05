<?php

namespace App\Services\Interfaces\Common;

interface IConfigService {
    
    public function getConfigValue(string $key) : mixed;

    public function getRouteList(): array;
}