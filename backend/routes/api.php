<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Common\ImageProxyController;
use App\Http\Controllers\Api\Common\PushSubscriptionController;
use App\Http\Controllers\Api\Customize\NameplateController;
use App\Http\Controllers\Api\Customize\ProfilePictureBorderController;
use App\Http\Controllers\Api\Customize\ThemeController;
use App\Http\Controllers\Api\Emoji\CustomEmojiController;
use App\Http\Controllers\Api\Emoji\GifController;
use App\Http\Controllers\Api\Emoji\ReactionController;
use App\Http\Controllers\Api\File\AttachmentController;
use App\Http\Controllers\Api\File\FileController;
use App\Http\Controllers\Api\Message\GroupController;
use App\Http\Controllers\Api\Message\GroupFileController;
use App\Http\Controllers\Api\Message\GroupManagementController;
use App\Http\Controllers\Api\Message\MessageController;
use App\Http\Controllers\Api\Realtime\RealtimeController;
use App\Http\Controllers\Api\User\FriendController;
use App\Http\Controllers\Api\User\PresenceController;
use App\Http\Controllers\Api\User\ProfileController;
use App\Http\Controllers\Api\Voice\CallController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1,login:');

Route::get('/auth/config', [AuthController::class, 'config']);

Route::middleware('throttle:5,1,auth:')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

Route::post('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->whereNumber('id')
    ->middleware(['signed:relative', 'throttle:6,1,verify:'])
    ->name('api.verification.verify');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/files/{id}', [FileController::class, 'show'])->whereNumber('id')->name('api.files.show');
    Route::post('/attachments', [AttachmentController::class, 'store'])->middleware('throttle:60,1,attachments:');

    Route::get('/realtime/config', [RealtimeController::class, 'config']);

    Route::get('/push/config', [PushSubscriptionController::class, 'config']);
    Route::post('/push-subscription', [PushSubscriptionController::class, 'update'])->middleware('throttle:20,1,push:');
    Route::delete('/push-subscription', [PushSubscriptionController::class, 'destroy'])->middleware('throttle:20,1,push:');

    // Link preview images from hosts that block hotlinking (used by LinkCrawlerJob)
    Route::get('/proxy/image', [ImageProxyController::class, 'proxy'])->middleware('throttle:120,1,proxy:')->name('image.proxy');

    // Chat
    Route::middleware('throttle:240,1,chat:')->group(function () {
        Route::get('/groups', [GroupController::class, 'index']);
        Route::get('/groups/{id}', [GroupController::class, 'show'])->whereNumber('id');
        Route::post('/groups/{id}/read', [GroupController::class, 'markRead'])->whereNumber('id');
        // Running groups (owner / member) and my own settings of a conversation
        Route::post('/groups', [GroupManagementController::class, 'store'])->middleware('throttle:20,1,group-create:');
        Route::patch('/groups/{id}', [GroupManagementController::class, 'update'])->whereNumber('id');
        Route::post('/groups/{id}/picture', [GroupManagementController::class, 'updatePicture'])->whereNumber('id');
        Route::delete('/groups/{id}/picture', [GroupManagementController::class, 'destroyPicture'])->whereNumber('id');
        Route::post('/groups/{id}/members', [GroupManagementController::class, 'addMembers'])->whereNumber('id');
        Route::delete('/groups/{id}/members/{userId}', [GroupManagementController::class, 'removeMember'])->whereNumber(['id', 'userId']);
        Route::post('/groups/{id}/leave', [GroupManagementController::class, 'leave'])->whereNumber('id');
        Route::put('/groups/{id}/mute', [GroupManagementController::class, 'mute'])->whereNumber('id');
        Route::put('/groups/{id}/pin', [GroupManagementController::class, 'pin'])->whereNumber('id');
        Route::post('/groups/{id}/clear', [GroupManagementController::class, 'clear'])->whereNumber('id');
        Route::post('/groups/{id}/typing', [GroupController::class, 'typing'])->whereNumber('id')->middleware('throttle:30,1,typing:');

        Route::get('/groups/{groupId}/messages', [MessageController::class, 'index'])->whereNumber('groupId');
        Route::get('/groups/{groupId}/pins', [MessageController::class, 'pins'])->whereNumber('groupId');
        Route::get('/groups/{groupId}/messages/search', [MessageController::class, 'search'])->whereNumber('groupId')->middleware('throttle:60,1,search:');
        Route::get('/groups/{groupId}/files', [GroupFileController::class, 'index'])->whereNumber('groupId');
        Route::post('/groups/{groupId}/messages', [MessageController::class, 'store'])->whereNumber('groupId')->middleware('throttle:60,1,send:');
        Route::get('/messages/{id}', [MessageController::class, 'show'])->whereNumber('id');
        Route::patch('/messages/{id}', [MessageController::class, 'update'])->whereNumber('id');
        Route::delete('/messages/{id}', [MessageController::class, 'destroy'])->whereNumber('id');
        Route::delete('/messages/{id}/files/{fileId}', [MessageController::class, 'destroyAttachment'])->whereNumber(['id', 'fileId']);
        Route::put('/messages/{id}/pin', [MessageController::class, 'pin'])->whereNumber('id');
        Route::post('/messages/{id}/reactions', [ReactionController::class, 'toggle'])->whereNumber('id')->middleware('throttle:120,1,reactions:');
        Route::get('/reactions/frequent', [ReactionController::class, 'frequent']);
    });

    // Each limit has its own prefix: unnamed throttles share one counter per user otherwise

    // Friends window
    Route::middleware('throttle:120,1,friends:')->group(function () {
        Route::get('/friends', [FriendController::class, 'index']);
        Route::post('/friends/requests', [FriendController::class, 'store'])->middleware('throttle:20,1,friend-requests:');
        Route::post('/friends/requests/{userId}/accept', [FriendController::class, 'accept'])->whereNumber('userId');
        Route::post('/friends/requests/{userId}/decline', [FriendController::class, 'decline'])->whereNumber('userId');
        Route::delete('/friends/requests/{userId}', [FriendController::class, 'cancel'])->whereNumber('userId');
        Route::delete('/friends/{userId}', [FriendController::class, 'destroy'])->whereNumber('userId');
        Route::post('/friends/{userId}/conversation', [FriendController::class, 'conversation'])->whereNumber('userId');
    });

    // Presence (every open tab) and the chosen status / personal message
    Route::middleware('throttle:60,1,presence:')->group(function () {
        Route::post('/presence/heartbeat', [PresenceController::class, 'heartbeat']);
        Route::post('/presence/leave', [PresenceController::class, 'leave']);
        Route::patch('/profile/status', [PresenceController::class, 'update']);
    });

    // GIF picker (Klipy)
    Route::middleware('throttle:120,1,gifs:')->group(function () {
        Route::get('/gifs/trending', [GifController::class, 'trending']);
        Route::get('/gifs/search', [GifController::class, 'search']);
        Route::get('/gifs/categories', [GifController::class, 'categories']);
        Route::get('/gifs/favorites', [GifController::class, 'favorites']);
        Route::put('/gifs/favorites/{id}', [GifController::class, 'addFavorite'])->where('id', '[A-Za-z0-9_-]{1,64}');
        Route::delete('/gifs/favorites/{id}', [GifController::class, 'removeFavorite'])->where('id', '[A-Za-z0-9_-]{1,64}');
    });

    // Voice/video calls (WebRTC signaling is chatty: own, higher limits)
    Route::middleware('throttle:600,1,calls:')->group(function () {
        Route::get('/calls/active', [CallController::class, 'active']);
        Route::get('/calls/signals/{id}', [CallController::class, 'takeSignal'])->whereUuid('id');
        Route::get('/groups/{groupId}/call', [CallController::class, 'show'])->whereNumber('groupId');
        Route::post('/groups/{groupId}/call/join', [CallController::class, 'join'])->whereNumber('groupId')->middleware('throttle:20,1,call-join:');
        Route::post('/groups/{groupId}/call/leave', [CallController::class, 'leave'])->whereNumber('groupId');
        Route::post('/groups/{groupId}/call/heartbeat', [CallController::class, 'heartbeat'])->whereNumber('groupId');
        Route::post('/groups/{groupId}/call/signal', [CallController::class, 'signal'])->whereNumber('groupId');
    });

    Route::middleware('throttle:60,1,settings:')->group(function () {
        // Profile (settings → Profile, Password)
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::put('/profile', [ProfileController::class, 'update']);
        Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar']);
        Route::post('/profile/cover', [ProfileController::class, 'updateCover']);
        Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->middleware('throttle:6,1,password:');

        Route::post('/profile/nameplate', [NameplateController::class, 'store']);
        Route::delete('/profile/nameplate', [NameplateController::class, 'destroy']);

        Route::get('/profile-picture-borders', [ProfilePictureBorderController::class, 'index']);

        // Themes (settings → Style)
        Route::get('/themes', [ThemeController::class, 'index']);
        Route::post('/themes', [ThemeController::class, 'store']);
        Route::put('/themes/{id}', [ThemeController::class, 'update'])->whereNumber('id');
        Route::post('/themes/{id}/activate', [ThemeController::class, 'activate'])->whereNumber('id');
        Route::delete('/themes/{id}', [ThemeController::class, 'destroy'])->whereNumber('id');

        // Custom emoticons (settings → Emoticons)
        Route::get('/emojis', [CustomEmojiController::class, 'index']);
        Route::post('/emojis', [CustomEmojiController::class, 'store']);
        Route::post('/emojis/{id}/image', [CustomEmojiController::class, 'updateImage'])->whereNumber('id');
        Route::delete('/emojis/{id}', [CustomEmojiController::class, 'destroy'])->whereNumber('id');
    });
});
