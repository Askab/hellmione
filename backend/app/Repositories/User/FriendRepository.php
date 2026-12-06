<?php

namespace App\Repositories\User;

use App\Models\User;
use App\Models\UsersUsersConnection;
use App\Repositories\Interfaces\User\IFriendRepository;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class FriendRepository implements IFriendRepository
{
    private const CARD_RELATIONS = ['profilePicture.border', 'nameplate'];

    /**
     * Users connected to `$userId` through users_users_connections, with `requested_at` (the
     * connection's created_at).
     */
    private function connected(int $userId, bool $accepted, ?string $direction = null): Builder
    {
        return User::query()
            ->join('users_users_connections as uuc', function ($join) use ($userId, $direction) {
                $join->where(function ($on) use ($userId, $direction) {
                    if ($direction !== 'outgoing') {
                        // They asked me
                        $on->orWhere(fn ($q) => $q->whereColumn('uuc.requester_id', 'users.id')->where('uuc.receiver_id', $userId));
                    }
                    if ($direction !== 'incoming') {
                        // I asked them
                        $on->orWhere(fn ($q) => $q->whereColumn('uuc.receiver_id', 'users.id')->where('uuc.requester_id', $userId));
                    }
                });
            })
            ->where('uuc.is_accepted', $accepted)
            ->select('users.*', 'uuc.created_at as requested_at')
            ->with(self::CARD_RELATIONS);
    }

    public function friendsOf(int $userId): Collection
    {
        return $this->connected($userId, true)->orderBy('users.name')->get()->unique('id')->values();
    }

    public function incomingRequestsOf(int $userId): Collection
    {
        return $this->connected($userId, false, 'incoming')->orderByDesc('uuc.created_at')->get();
    }

    public function outgoingRequestsOf(int $userId): Collection
    {
        return $this->connected($userId, false, 'outgoing')->orderByDesc('uuc.created_at')->get();
    }

    public function connectionBetween(int $userId, int $otherId): ?UsersUsersConnection
    {
        return UsersUsersConnection::query()
            ->where(fn ($q) => $q->where('requester_id', $userId)->where('receiver_id', $otherId))
            ->orWhere(fn ($q) => $q->where('requester_id', $otherId)->where('receiver_id', $userId))
            // A friendship wins over a leftover request
            ->orderByDesc('is_accepted')
            ->first();
    }

    public function createRequest(int $requesterId, int $receiverId): UsersUsersConnection
    {
        return UsersUsersConnection::create([
            'requester_id' => $requesterId,
            'receiver_id' => $receiverId,
            'is_accepted' => false,
        ]);
    }

    public function accept(UsersUsersConnection $connection): void
    {
        $connection->forceFill(['is_accepted' => true])->save();
    }

    public function delete(UsersUsersConnection $connection): void
    {
        // Older data may hold more rows for one pair
        UsersUsersConnection::query()
            ->where(fn ($q) => $q->where('requester_id', $connection->requester_id)->where('receiver_id', $connection->receiver_id))
            ->orWhere(fn ($q) => $q->where('requester_id', $connection->receiver_id)->where('receiver_id', $connection->requester_id))
            ->delete();
    }

    public function findUserByEmail(string $email): ?User
    {
        return User::where('email', $email)->first();
    }
}
