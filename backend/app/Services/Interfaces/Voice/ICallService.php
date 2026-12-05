<?php

namespace App\Services\Interfaces\Voice;

use App\Exceptions\CallFullException;

/**
 * Who is in which group call, with their media state. Calls live in the cache.
 *
 * A call state: [
 *   'group_id' => int, 'started_at' => int (ms),
 *   'participants' => [userId => ['user_id', 'joined_at', 'last_seen', 'muted', 'deafened', 'camera', 'screen']]
 * ]
 */
interface ICallService
{
    public const MEDIA_FLAGS = ['muted', 'deafened', 'camera', 'screen'];

    /**
     * The call of a group (stale participants removed), or null when nobody is in it.
     */
    public function getCall(int $groupId): ?array;

    /**
     * Joins the user to the group's call (leaving any other call first).
     *
     * @throws CallFullException when the call has max_participants already
     */
    public function join(int $groupId, int $userId, array $media = []): array;

    /**
     * Removes the user from the group's call. Returns the remaining call or null.
     */
    public function leave(int $groupId, int $userId): ?array;

    /**
     * Keeps the user in the call and updates the media flags. Null if not in the call.
     */
    public function heartbeat(int $groupId, int $userId, array $media = []): ?array;

    public function isInCall(int $groupId, int $userId): bool;

    /**
     * The group the user is currently in a call with, or null.
     */
    public function currentCallOf(int $userId): ?int;

    /**
     * Active calls of the given groups: [groupId => ['user_ids' => [userId, …], 'live' => bool]]
     * (`live`: someone is sharing their screen).
     */
    public function activeCalls(array $groupIds): array;

    /**
     * Stores an SDP for one recipient; returns the mailbox id.
     */
    public function storeSignal(int $groupId, int $fromUserId, int $toUserId, array $signal): string;

    /**
     * Takes (reads and deletes) a stored SDP if it was sent to the user.
     */
    public function takeSignal(string $id, int $userId): ?array;

    /**
     * ICE servers for the browser (TURN credentials included when configured).
     */
    public function iceServers(int $userId): array;
}
