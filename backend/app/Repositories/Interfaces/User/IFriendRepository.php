<?php

namespace App\Repositories\Interfaces\User;

use App\Models\User;
use App\Models\UsersUsersConnection;
use Illuminate\Database\Eloquent\Collection;

/**
 * Friendships and friend requests (users_users_connections: requester → receiver, is_accepted).
 */
interface IFriendRepository
{
    /** Accepted friends, by name, with avatar/border/nameplate. */
    public function friendsOf(int $userId): Collection;

    /** Users who asked me (pivot `requested_at`), newest first. */
    public function incomingRequestsOf(int $userId): Collection;

    /** Users I asked (pivot `requested_at`), newest first. */
    public function outgoingRequestsOf(int $userId): Collection;

    /** The connection between two users in either direction, if any. */
    public function connectionBetween(int $userId, int $otherId): ?UsersUsersConnection;

    public function createRequest(int $requesterId, int $receiverId): UsersUsersConnection;

    public function accept(UsersUsersConnection $connection): void;

    public function delete(UsersUsersConnection $connection): void;

    public function findUserByEmail(string $email): ?User;
}
