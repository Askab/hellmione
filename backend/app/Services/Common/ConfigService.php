<?php

namespace App\Services\Common;

use App\Services\Interfaces\Common\IConfigService;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;

class ConfigService implements IConfigService {

    public function getConfigValue(string $key) : mixed {

        return config($key);
    }

    public function getRouteList(): array {

        $rawList = Route::getRoutes()->getRoutesByName();
        $list = [];

        foreach ($rawList as $name => $value) {

            if($value->uri() == '/')
                    continue;

            if($name == 'login' || strpos($name, 'generated') !== false)
                continue;

                $exploded = explode('.', $name);
                $subKey = $exploded[1] ?? $exploded[0];

                $subKey = Str::camel($subKey);

                if(! isset($list[$exploded[0]])){
                    $list[$exploded[0]] = new \stdClass();
                }

                $list[$exploded[0]]->{$subKey} = '/' . str_replace('{id}',0, $value->uri());
                
        }

        unset($list['login']);
        unset($list['boot']);
        unset($list['storage']);

        return $list;

    }
}