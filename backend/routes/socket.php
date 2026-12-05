<?php

use App\Http\Controllers\Socket\PusherController;
use App\Http\Controllers\VoiceController;
use App\Http\Controllers\Socket\WebRTCController;

use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth']], function () {
    /**
     * Voice
     */
    Route::group(['prefix' => 'voice'], 
        function () {

            Route::post('/join', [VoiceController::class, 'joinCall'])->name('voice.join');

            Route::post('/leave', [VoiceController::class, 'leaveCall'])->name('voice.leave');
        });

    /**
     * WebRTC
     */
    Route::post('/webrtc/signal', [WebRTCController::class, 'signal'])->name('webrtc.signal');

    Route::get('/webrtc/get-signal/{key}', [WebRTCController::class, 'getSignalFromCache'])
        ->name('webrtc.get-signal');

    /**
     * Pusher
     */
    Route::post('/pusher/auth', [PusherController::class, 'auth'])->name('pusher.auth');
});