<?php

use App\Http\Controllers\AuthController;

Route::group(['middleware' => 'throttle:10,1'], function () {

    /**
     * Login
     */
    //Route::get('/login', [AuthController::class, 'loginPage'])->name('login');
    //Route::post('/login', [AuthController::class, 'login'])->name('login.auth');

    /**
     * Logout
     */
    Route::get('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

    /**
     * Password
     */
    Route::get('/forgot-password', [AuthController::class, 'forgotPasswordPage'])->name('password.forgot');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->name('password.forgot.auth');
    Route::get('/reset-password/{token}', [AuthController::class, 'resetPasswordPage'])->name('password.reset');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->name('password.reset.auth');

    /**
     * Register
     */
    Route::get('/register', [AuthController::class, 'registerPage'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->name('register.auth');
    Route::get('/register/verify/{id}/{hash}', [AuthController::class, 'registerVerify'])->name('verification.verify');
});