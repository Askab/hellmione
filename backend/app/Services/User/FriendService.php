<?php

namespace App\Services\User;

use App\Events\PrivateWebsocket;
use App\Models\Group;
use App\Models\UsersUsersConnection;
use App\Repositories\Interfaces\User\IFriendRepository;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IFriendService;
use Illuminate\Validation\ValidationException;

class FriendService implements IFriendService
{
    public function __construct(
        protected IFriendRepository $friends,
        protected IGroupService $groups,
    ) {}

    public function overview(int $userId): array
    {
        return [
            'friends' => $this->friends->friendsOf($userId),
            'incoming' => $this->friends->incomingRequestsOf($userId),
            'outgoing' => $this->friends->outgoingRequestsOf($userId),
        ];
    }

    public function request(int $userId, string $email): string
    {
        $other = $this->friends->findUserByEmail($email);

        if ($other === null) {
            $this->fail('email', 'Nobody uses this email address.');
        }
        if ($other->id === $userId) {
            $this->fail('email', 'You cannot add yourself.');
        }

        $connection = $this->friends->connectionBetween($userId, $other->id);

        if ($connection?->is_accepted) {
            $this->fail('email', 'You are already friends.');
        }
        if ($connection && (int) $connection->requester_id === $userId) {
            $this->fail('email', 'You have already sent a request to this user.');
        }

        // They asked me already: that's a yes from both
        if ($connection) {
            $this->friends->accept($connection);
            $this->notify($userId, $other->id);

            return 'accepted';
        }

        $this->friends->createRequest($userId, $other->id);
        $this->notify($userId, $other->id);

        return 'requested';
    }

    public function accept(int $userId, int $requesterId): void
    {
        $connection = $this->pending($requesterId, $userId);
        $this->friends->accept($connection);
        $this->notify($userId, $requesterId);
    }

    public function decline(int $userId, int $requesterId): void
    {
        $this->friends->delete($this->pending($requesterId, $userId));
        $this->notify($userId, $requesterId);
    }

    public function cancel(int $userId, int $receiverId): void
    {
        $this->friends->delete($this->pending($userId, $receiverId));
        $this->notify($userId, $receiverId);
    }

    public function remove(int $userId, int $friendId): void
    {
        $connection = $this->friends->connectionBetween($userId, $friendId);

        if (! $connection?->is_accepted) {
            abort(404);
        }

        $this->friends->delete($connection);
        $this->notify($userId, $friendId);
    }

    public function conversationWith(int $userId, int $friendId): Group
    {
        if (! $this->friends->connectionBetween($userId, $friendId)?->is_accepted) {
            abort(404);
        }

        return $this->groups->getOrCreateConversation($userId, $friendId);
    }

    /**
     * The not yet accepted request from `$requesterId` to `$receiverId` (404 when there is none).
     */
    private function pending(int $requesterId, int $receiverId): UsersUsersConnection
    {
        $connection = $this->friends->connectionBetween($requesterId, $receiverId);

        if ($connection === null || $connection->is_accepted || (int) $connection->requester_id !== $requesterId) {
            abort(404);
        }

        return $connection;
    }

    private function notify(int ...$userIds): void
    {
        foreach ($userIds as $id) {
            $other = $userIds[0] === $id ? $userIds[1] : $userIds[0];
            event(new PrivateWebsocket($id, 'friend.updated', ['user_id' => $other]));
        }
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
