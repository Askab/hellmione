<?php

namespace App\Http\Controllers\Socket;

use App\Services\Interfaces\Common\ICacheService;
use App\Services\Interfaces\Common\IConfigService;
use App\Events\WebRTCSignalEvent;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Broadcasting\BroadcastException;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\JsonResponse;

class WebRTCController extends Controller
{
    public function __construct(
        protected ICacheService $cacheService,
        protected IConfigService $configService
    ) {}

    public function signal(Request $request) : JsonResponse {

        $signal = $request->input('signal');

        $payload = [
            'roomId' => $request->input('roomId'),
            'from'   => $request->input('from'),
            'to'     => $request->input('to', 'all'),
            'type'   => $request->input('type'),
            'signal' => $signal,
        ];

        if(isset($signal['sdp']) === true){

            $sdpSizeBytes = mb_strlen($signal['sdp'], '8bit');

            $maxSizeWithoutCache = $this->configService
                                    ->getConfigValue('webrtc.sdp.maxSizeWithoutCache');

            /**
             * If the SDP is too big, we cache it.
             */
            if($sdpSizeBytes > $maxSizeWithoutCache) {
                
                $cacheKey = "webrtc_signal_{$payload['roomId']}" . time();

                if(! $this->cacheService->put($cacheKey, $signal, 600)){

                    return response()->json(['status' => 'Signal cache ERROR']);
                }

                unset($payload['signal']);
                $payload['signal'] = [];
                $payload['signal']['hasCacheKey'] = true;
                $payload['signal']['cacheKey'] = $cacheKey;
            }
        }

        try{

            broadcast(new WebRTCSignalEvent($payload))
                ->toOthers();

        } catch (BroadcastException $e) {
            Log::error($e);
        }

        return response()->json(['status' => 'signal ok']);
    }

    public function getSignalFromCache(string $key) : JsonResponse {

        $signal = $this->cacheService->get($key);

        if($signal === null) {
            return response()->json(['signal' => null]);
        }

        return response()->json(['signal' => $signal]);
    }
}