<?php

use App\Http\Controllers\Customize\ThemeController;

/**
 * Theme
 */
Route::group(['prefix' => 'theme'], 
function () {

    Route::post('/create', [ThemeController::class, 'create'])->name('theme.create');

    Route::post('/delete', [ThemeController::class, 'delete'])->name('theme.delete');

    Route::post('/set-active', [ThemeController::class, 'setActive'])->name('theme.setActive');
});