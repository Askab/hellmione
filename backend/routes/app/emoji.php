<?php

use App\Http\Controllers\Emoji\CustomEmojiController;

/**
 * Emoji
 */
Route::group(['prefix' => 'custom-emojis'], 
function () {

    Route::get('/all', [CustomEmojiController::class, 'all'])->name('emoji.list');

    Route::post('/create', [CustomEmojiController::class, 'create'])->name('emoji.create');
    Route::post('/update', [CustomEmojiController::class, 'update'])->name('emoji.update');
    Route::post('/delete', [CustomEmojiController::class, 'delete'])->name('emoji.delete');
});