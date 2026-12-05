<?php

use App\Http\Controllers\Emoji\GifController;

/**
 * Gif
 */
Route::group(['prefix' => 'gif'], 
function () {

    Route::post('/popular', [GifController::class, 'popular'])->name('gif.popular');

    Route::post('/search', [GifController::class, 'search'])->name('gif.search');

    Route::post('/get-favorites', [GifController::class, 'getFavorites'])->name('gif.get-favorites');

    Route::post('/toggle-favorite', [GifController::class, 'toggleFavorite'])->name('gif.toggle-favorite');

});