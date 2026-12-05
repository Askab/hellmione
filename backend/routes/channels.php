<?php

use App\Models\Group;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('websocket.user.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('room-{roomId}', function ($user, $roomId) {

    // Itt ellenőrzöd az adatbázisban a jogosultságot
    return Group::where('id', $roomId)->first()->members()->where('groups_users_connections.user_id', $user->id)->exists(); 
});
