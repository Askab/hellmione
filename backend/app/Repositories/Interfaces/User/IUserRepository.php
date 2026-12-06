<?php

namespace App\Repositories\Interfaces\User;

use App\Models\User;
use App\Models\UsersUsersConnection;
use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;

interface IUserRepository extends ICommonRepository
{
    /**
     * Returns the data in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData): LengthAwarePaginator;

    /**
     * Return with a User model
     */
    public function getById(int $id): ?User;

    /**
     * Returns with a User model by email
     *
     * @param  string  $email
     */
    public function getByEmail($email): ?User;

    /**
     * Returns a collection of User statuses
     */
    public function getUserStatuses(): Collection;

    /**
     * Returns a collection of users that are friends of the given user id
     */
    public function getUsersFriends(int $userId): SupportCollection;

    public function getUsersMutualFriends(int $currentUserId, int $otherUserId): Collection;

    /**
     * Retrieves a collection of user pending friend requests associated with the given user id.
     *
     * @param  int  $userId  The ID of the user to retrieve the pending friend requests for.
     * @return SupportCollection A collection of user pending friend requests associated with the given user id.
     */
    public function getUsersPendingFriendRequests(int $userId): SupportCollection;

    /**
     * Retrieves a collection of files associated with the given user id.
     *
     * @param  int  $userId  The ID of the user to retrieve the files for.
     * @return Collection A collection of files associated with the given user id.
     */
    public function getUsersFiles(int $userId): Collection;

    /**
     * Creates a new User record
     */
    public function create(array $data): ?User;

    /**
     * Updates a User record
     *
     * @return User
     */
    public function update(int $id, array $data): bool;

    /**
     * Updates the user's password
     *
     * @return void
     */
    public function updatePassword(int $id, array $data): bool;

    /**
     * Updates a User record
     */
    public function setStatus(int $userId, int $id, bool $isPreferredId = true): bool;

    /**
     * Sets the last group ID for a user
     *
     * @param  int  $userId  The ID of the user to set the last group ID for.
     * @param  int  $groupId  The ID of the group to set as the last group ID.
     * @return bool True if the last group ID was successfully set, false otherwise.
     */
    public function setLastGroupId(int $userId, int $groupId): bool;

    /**
     * Sends a friend request from one user to another.
     *
     * @param  int  $requesterId  The ID of the user sending the request.
     * @param  int  $receiverId  The ID of the user to receive the request.
     * @return bool True if the friend request was successfully sent, false otherwise.
     */
    public function sendFriendRequest(int $requesterId, int $receiverId): bool;

    /**
     * Retrieves the friend status of a given requester and receiver
     *
     * @param  int  $currentUserId  The ID of the current user.
     * @param  int  $otherUserId  The ID of the other user.
     * @return UsersUsersConnection|null The friend status of the given requester and receiver, or null if it doesn't exist.
     */
    public function getFriendStatus(int $currentUserId, int $otherUserId): ?UsersUsersConnection;

    /**
     * Accepts a friend request from one user to another.
     *
     * @param  int  $userId  The ID of the user accepting the request.
     * @param  int  $requesterId  The ID of the user sending the request.
     * @return bool True if the friend request was successfully accepted, false otherwise.
     */
    public function acceptFriendRequest(int $userId, int $requesterId): bool;

    /**
     * Declines a friend request from one user to another.
     *
     * @param  int  $userId  The ID of the user declining the request.
     * @param  int  $requesterId  The ID of the user sending the request.
     * @return bool True if the friend request was successfully declined, false otherwise.
     */
    public function declineFriendRequest(int $userId, int $requesterId): bool;

    /**
     * Cancels a friend request from one user to another.
     *
     * @param  int  $userId  The ID of the user cancelling the request.
     * @param  int  $receiverId  The ID of the user sending the request.
     * @return bool True if the friend request was successfully cancelled, false otherwise.
     */
    public function cancelFriendRequest(int $userId, int $receiverId): bool;

    /**
     * Removes a friend from a user.
     *
     * @param  int  $userId  The ID of the user removing the friend.
     * @param  int  $friendId  The ID of the friend to remove.
     * @return bool True if the friend was successfully removed, false otherwise.
     */
    public function removeFriend(int $userId, int $friendId): bool;

    /**
     * Deletes a User record by id
     */
    public function delete(int $id): bool;

    /**
     * Updates the status columns that are given (null: unchanged): `effective` → user_status_id
     * (what others see), `preferred` → user_preferred_status_id (what the user chose).
     */
    public function updateStatus(int $userId, ?int $effective = null, ?int $preferred = null): void;

    /** Marks a heartbeat of the user (presence). */
    public function touchLastSeen(int $userId): void;

    /** Users shown as present (not offline) whose last heartbeat is older than `$before`. */
    public function staleOnlineUserIds(\DateTimeInterface $before, int $offlineId): array;

    /**
     * Who may see this user's status changes: their friends, the members of their groups and
     * the user (other tabs).
     */
    public function audienceIds(int $userId): array;
}
