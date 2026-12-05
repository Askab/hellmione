<?php

use App\Http\Controllers\UserController;
use App\Http\Controllers\Common\SettingsController;

/**
 * User
 */
Route::group(['prefix' => 'user'], 
    function () {
        Route::post('/profile', [UserController::class, 'getProfile'])->name('user.profile');

        Route::post('/friends', [UserController::class, 'getFriends'])->name('user.friends');

        Route::post('/pending-friends', [UserController::class, 'getPendingFriends'])->name('user.pending-friends');

        Route::post('/send-friend-request', [UserController::class, 'sendFriendRequest'])->name('user.send-friend-request');

        Route::post('/send-friend-request-by-id', [UserController::class, 'sendFriendRequestById'])->name('user.send-friend-request-by-id');

        Route::post('/accept-friend-request', [UserController::class, 'acceptFriendRequest'])->name('user.accept-friend-request');

        Route::post('/decline-friend-request', [UserController::class, 'declineFriendRequest'])->name('user.decline-friend-request');

        Route::post('/cancel-friend-request', [UserController::class, 'cancelFriendRequest'])->name('user.cancel-friend-request');

        Route::post('/remove-friend', [UserController::class, 'removeFriend'])->name('user.remove-friend');

        Route::post('/files', [UserController::class, 'getFiles'])->name('user.files');

        Route::get('/set-status/{id}', [UserController::class, 'setStatus'])->name('user.set-status');

        Route::post('/update', [UserController::class, 'update'])->name('user.update');

        Route::post('/password/update', [UserController::class, 'passwordUpdate'])->name('user.password.update');

        Route::post('/settings/set', [SettingsController::class, 'set'])->name('user.settings.set');
});