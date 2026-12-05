<?php

namespace App\Services\Interfaces\User;

use App\Models\User;

use App\Models\UsersUsersConnection;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;

interface IUserService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : User|null;

    public function getByEmail($email) : User|null;

    /**
     * Returns a collection of User statuses
     * 
     * @return Collection
     */
    public function getUserStatuses() : Collection;

    /**
     * Returns a collection of users that are friends of the given user id
     * 
     * @return SupportCollection
     */
    public function getUsersFriends() : SupportCollection;

    public function getUsersMutualFriends(int $otherUserId) : Collection;

    /**
     * Retrieves a collection of user pending friend requests associated with the given user id.
     *
     * @return SupportCollection A collection of user pending friend requests associated with the given user id.
     */
    public function getUsersPendingFriendRequests() : SupportCollection;

    /**
     * Sends a friend request from one user to another.
     * 
     * @param string $receiverEmail The email of the user to receive the request.
     * 
     * @return bool True if the friend request was successfully sent, false otherwise.
     */
    public function sendFriendRequest(string $receiverEmail) : bool;

    public function sendFriendRequestById(int $userId) : bool;

    public function getFriendStatus(int $otherUserId) : UsersUsersConnection|null;

    public function acceptFriendRequest(int $requesterId) : bool;

    public function declineFriendRequest(int $requesterId) : bool;

    public function cancelFriendRequest(int $receiverId) : bool;

    public function removeFriend(int $friendId) : bool;

    /**
     * Retrieves a collection of files associated with the given user id.
     *
     * @return Collection A collection of files associated with the given user id.
     */
    public function getUsersFiles() : Collection;

    public function getCurrentUser() : User|null;

    public function create(array $data) : User | null;

    public function verify(int $id, string $hash) : bool;

    public function update(int $id, array $data) : bool;

    /**
     * Updates a user without notifying the group members of the change
     * 
     * @param int $id
     * @param array $data
     * @return bool
     */
    public function updateSilent(int $id, array $data) : bool;

    /**
     * Updates the user's password
     * 
     * @param int $id
     * @param array $data
     * 
     * 0 if successful
     * 1 if old password is incorrect
     * 2 if new password is the same as the old password
     * 3 if new password != new password confirmation
     * 4 if db error
     * @return int
     */
    public function updatePassword(array $data) : int;

    public function sendResetPasswordEmail(Request $request) : bool;

    public function resetPassword(Request $request, string $token) : bool;

    public function setStatus(int $id, bool $isPreferredId = true) : bool;

    /**
     * Sets the last group ID for a user
     * 
     * @param int $groupId The ID of the group to set as the last group ID.
     * 
     * @return bool True if the last group ID was successfully set, false otherwise.
     */
    public function setLastGroupId(int $groupId) : bool;

    public function handleAuthStatus(bool $isLoggedIn): User;

    public function delete(int $id) : bool;
}