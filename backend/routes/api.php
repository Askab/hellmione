<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Customize\NameplateController;
use App\Http\Controllers\Api\Customize\ProfilePictureBorderController;
use App\Http\Controllers\Api\Customize\ThemeController;
use App\Http\Controllers\Api\Emoji\CustomEmojiController;
use App\Http\Controllers\Api\File\FileController;
use App\Http\Controllers\Api\User\ProfileController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::get('/auth/config', [AuthController::class, 'config']);

Route::middleware('throttle:5,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);
});

Route::post('/email/verify/{id}/{hash}', [AuthController::class, 'verifyEmail'])
    ->whereNumber('id')
    ->middleware(['signed:relative', 'throttle:6,1'])
    ->name('api.verification.verify');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/files/{id}', [FileController::class, 'show'])->whereNumber('id')->name('api.files.show');

    Route::middleware('throttle:60,1')->group(function () {
        // Profile (settings → Profile, Password)
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::put('/profile', [ProfileController::class, 'update']);
        Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar']);
        Route::post('/profile/cover', [ProfileController::class, 'updateCover']);
        Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->middleware('throttle:6,1');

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
