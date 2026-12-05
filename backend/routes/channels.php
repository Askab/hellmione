<?php

use App\Services\Interfaces\Message\IGroupService;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Personal realtime events (App\Events\PrivateWebsocket)
Broadcast::channel('websocket.user.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

// Presence of a group call: members of the group can join; clients use it to notice
// at once when a participant disconnects (closed tab, lost network)
Broadcast::channel('call.{groupId}', function ($user, $groupId) {
    $isMember = app(IGroupService::class)->checkUserIsMember((int) $groupId, $user->id);

    return $isMember ? ['id' => $user->id, 'name' => $user->name] : false;
});
