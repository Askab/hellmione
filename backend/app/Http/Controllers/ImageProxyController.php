<?php

namespace App\Http\Controllers;

use App\Services\Interfaces\Common\IConfigService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ImageProxyController extends Controller
{
    public function __construct(
        protected IConfigService $configService
    ){}

    public function proxy(Request $request)
    {
        $url = $request->query('url');

        try {

            if(str_contains($url, 'facebook.com')) {

                $response = Http::withHeaders([
                    'User-Agent' => $this->configService->getConfigValue('crawler.user_agent'),
                    'Accept' => 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
                    'Referer' => 'https://www.facebook.com/', // Ez néha segít "átverni" a hash ellenőrzést
                ])->get($url);
                
            } else {
                // Letöltjük a képet a szerverrel
                $response = Http::withHeaders([
                    'User-Agent' => $this->configService->getConfigValue('crawler.user_agent')
                ])->get($url);

                if ($response->failed()) {
                    abort(404);
                }
            }

            // Visszaadjuk a képet a saját domainünk alatt
            return response($response->body())
                ->header('Content-Type', $response->header('Content-Type'))
                ->header('Cache-Control', 'public, max-age=86400') // 1 napos cache a böngészőnek
                ->header('Access-Control-Allow-Origin', '*'); 

        } catch (\Exception $e) {
            Log::error($e);
            abort(500);
        }
    }
}
