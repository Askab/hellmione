<?php

namespace App\Http\Controllers\Api\Realtime;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\Common\IConfigService;
use Illuminate\Http\JsonResponse;

class RealtimeController extends Controller
{
    public function __construct(
        protected IConfigService $configService
    ) {}

    /**
     * Public websocket settings for Laravel Echo in the SPA (the app key is public;
     * the secret stays on the server).
     */
    public function config(): JsonResponse
    {
        $pusher = $this->configService->getConfigValue('broadcasting.connections.pusher');

        return response()->json([
            'broadcaster' => 'pusher',
            'key' => $pusher['key'] ?? null,
            'cluster' => $pusher['options']['cluster'] ?? null,
            'auth_endpoint' => '/broadcasting/auth',
        ]);
    }
}
