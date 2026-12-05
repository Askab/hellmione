<?php

use App\Http\Controllers\HomeController;
use App\Http\Controllers\PushSubscriptionController;

Route::post('/push-subscription', [PushSubscriptionController::class, 'update']);

Route::get('/conversation/{groupId?}', [HomeController::class, 'index'])->name('home');

Route::post('/boot', [HomeController::class, 'boot'])->name('boot');