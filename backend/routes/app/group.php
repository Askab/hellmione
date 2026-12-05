<?php

use App\Http\Controllers\Message\GroupController;

/**
 * Group
 */
Route::group(['prefix' => 'group'], 
function () {

    Route::post('/all', [GroupController::class, 'getAll'])->name('group.all');

    Route::post('/get', [GroupController::class, 'getGroup'])->name('group.get');

    Route::post('/create', [GroupController::class, 'createGroup'])->name('group.create');

    Route::post('/update', [GroupController::class, 'updateGroup'])->name('group.update');

    Route::post( '/get-members', [GroupController::class, 'getGroupMembers'])->name('group.get-members');

    Route::post( '/get-create-conversation', [GroupController::class, 'getOrCreateConversation'])->name('group.get-create-conversation');

    Route::post( '/get-members-who-can-join', [GroupController::class, 'getMembersWhoCanJoin'])
        ->name('group.get-members-who-can-join');

    Route::post('/add-members', [GroupController::class, 'addMembers'])->name('group.add-members');

    Route::post('/remove-members', [GroupController::class, 'removeMembers'])->name('group.remove-members');

    Route::post('/leave', [GroupController::class, 'leave'])->name('group.leave');

    Route::post('/delete-messages', [GroupController::class, 'deleteMessages'])->name('group.delete-messages');

    Route::post('/get-pinned-messages', [GroupController::class, 'getPinnedMessages'])->name('group.get-pinned-messages');

    Route::post('/get-files', [GroupController::class, 'getFiles'])->name('group.get-files');

    Route::post('/pin-to-sidebar', [GroupController::class, 'pinToSidebar'])->name('group.pin-to-sidebar');

    Route::post('/mute', [GroupController::class, 'mute'])->name('group.mute');
});