<?php

namespace App\Api\Gif\Klipy;

use App\Api\Gif\Interfaces\IGifProvider;

use App\Services\Interfaces\Common\IConfigService;

use GuzzleHttp\Psr7\Response;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;

class Klipy implements IGifProvider
{
    public function __construct(
        protected IConfigService $config
    ){}

    public function popular() : Collection 
    {
        $url = $this->config->getConfigValue('api.klipy.trending-url');
        $appKey = $this->config->getConfigValue('api.klipy.app-key');
        $limit = $this->config->getConfigValue('api.klipy.limit');
        $locale = $this->config->getConfigValue('api.klipy.locale');
        
        $response = $this->request($url, [
            'app_key' => $appKey, 
            'per_page' => $limit, 
            'locale' => $locale
            ]);

        if($response->getStatusCode() == 200){

            return collect($response->json()['data']);
        }

        return collect([]);
    }

    public function search(string $query) : Collection
    {
        $url = $this->config->getConfigValue('api.klipy.search-url');
        $appKey = $this->config->getConfigValue('api.klipy.app-key');
        $limit = $this->config->getConfigValue('api.klipy.limit');
        $locale = $this->config->getConfigValue('api.klipy.locale');

        $response = $this->request($url, [
            'app_key' => $appKey, 
            'per_page' => $limit, 
            'locale' => $locale,
            'q' => $query
        ]);

        if($response->getStatusCode() == 200){

            return collect($response->json()['data']);
        }

        return collect([]);
    }

    protected function request(string $url, array $params){

        return Http::withUrlParameters($params)
                ->get($url);
    }
}