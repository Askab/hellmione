<?php

use App\Http\Controllers\Message\MessageController;
use App\Http\Controllers\Emoji\MessageReactionController;

Route::group(['prefix' => 'message'], 
function () {

    Route::post('/create', [MessageController::class, 'create'])->name('message.create');
    Route::post('/update', [MessageController::class, 'update'])->name('message.update');
    Route::post('/delete', [MessageController::class, 'delete'])->name('message.delete');

    Route::post('/scroll', [MessageController::class, 'getMessagesByScrolling'])->name('message.scroll');

    Route::post( '/seen-now', [MessageController::class, 'seenNow'])->name('message.seen-now');

    Route::post('/react', [MessageReactionController::class, 'toggle'])->name('message.react');

    Route::post('/get-reactions', [MessageReactionController::class, 'getReactionsFor'])->name('message.get-reactions');

    Route::post('/search', [MessageController::class, 'search'])->name('message.search');

    Route::post('/pin', [MessageController::class, 'pin'])->name('message.pin');

    Route::post('/delete-attachment', [MessageController::class, 'deleteAttachment'])->name('message.delete-attachment');

    Route::post('/typing', [MessageController::class, 'typing'])->name('message.typing');
});