<?php

namespace App\Http\Controllers\Socket;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class PusherController extends Controller
{
    public function auth(Request $request): JsonResponse
    {
        $socketId = $request->post('socket_id');
        $channelName = $request->post('channel_name');
        
        $pusher = new \Pusher\Pusher(
            env('PUSHER_APP_KEY'),
            env('PUSHER_APP_SECRET'),
            env('PUSHER_APP_ID'),
            [
                'cluster' => env('PUSHER_APP_CLUSTER'),
                'useTLS' => true
            ]
        );

        return response()->json(json_decode($pusher->authorizeChannel($channelName, $socketId)));
    }
}
