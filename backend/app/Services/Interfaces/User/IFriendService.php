<?php

namespace App\Services\Interfaces\User;

use App\Models\Group;

/**
 * The Friends window: friends, requests, and private conversations with friends.
 * Every change notifies both users with 'friend.updated' ({ user_id }).
 *
 * Failures throw ValidationException with a message for the user.
 */
interface IFriendService
{
    /**
     * ['friends' => Collection, 'incoming' => Collection, 'outgoing' => Collection]
     */
    public function overview(int $userId): array;

    /**
     * Sends a request to the user with this email. If they already asked me, it becomes a
     * friendship. Returns 'requested' or 'accepted'.
     */
    public function request(int $userId, string $email): string;

    public function accept(int $userId, int $requesterId): void;

    public function decline(int $userId, int $requesterId): void;

    public function cancel(int $userId, int $receiverId): void;

    public function remove(int $userId, int $friendId): void;

    /**
     * The private conversation with a friend (created when there is none).
     */
    public function conversationWith(int $userId, int $friendId): Group;
}
