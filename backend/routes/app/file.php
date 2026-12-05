<?php

use App\Http\Controllers\ImageProxyController;
use App\Http\Controllers\File\FileController;

Route::group(['prefix' => 'file'], 
function () {

        Route::post('/upload', [FileController::class, 'upload'])->name('file.upload');
        Route::get('/preview/{id}', [FileController::class, 'preview'])->name('file.preview');
        Route::post('/download', [FileController::class, 'download'])->name('file.download');
        Route::post('/delete', [FileController::class, 'delete'])->name('file.delete');
});

Route::get('/proxy/image', [ImageProxyController::class, 'proxy'])->name('image.proxy');