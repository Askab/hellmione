<?php

use App\Http\Controllers\SettingsController;

/**
 * Settings
 */
Route::group(['prefix' => 'settings'], 
function () {

    Route::post('/menu', [SettingsController::class, 'loadMenu'])->name('settings.menu');

    Route::post('/profile', [SettingsController::class, 'loadProfile'])->name('settings.profile');

    Route::get('/profileOld', [SettingsController::class, 'loadProfileOld'])->name('settings.load');
});