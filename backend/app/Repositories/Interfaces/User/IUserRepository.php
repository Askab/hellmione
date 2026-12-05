<?php

namespace App\Repositories\Interfaces\User;

use App\Models\User;
use App\Models\UsersUsersConnection;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;

interface IUserRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a User model
     *
     * @param int $id
     * @return User
     */
    public function getById(int $id) : User|null;

    /**
     * Returns with a User model by email
     * 
     * @param string $email
     * @return User|null
     */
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
     * @param int $userId
     * @return SupportCollection
     */
    public function getUsersFriends(int $userId) : SupportCollection;

    public function getUsersMutualFriends(int $currentUserId, int $otherUserId) : Collection;

    /**
     * Retrieves a collection of user pending friend requests associated with the given user id.
     *
     * @param int $userId The ID of the user to retrieve the pending friend requests for.
     * @return SupportCollection A collection of user pending friend requests associated with the given user id.
     */
    public function getUsersPendingFriendRequests(int $userId) : SupportCollection;

    /**
     * Retrieves a collection of files associated with the given user id.
     *
     * @param int $userId The ID of the user to retrieve the files for.
     * @return Collection A collection of files associated with the given user id.
     */
    public function getUsersFiles(int $userId) : Collection;
	
	/**
     * Creates a new User record
     *
     * @param array $data
     * @return User|null
     */
    public function create(array $data): User|null;

    /**
     * Updates a User record
     *
     * @param int $id
     * @param array $data
     * @return User
     */
    public function update(int $id, array $data): bool;

    /**
     * Updates the user's password
     * 
     * @param int $id
     * @param array $data
     * @return void
     */
    public function updatePassword(int $id, array $data) : bool;

    /**
     * Updates a User record
     *
     * @param int $userId
     * @param int $id
     * @param bool $isPreferredId
     * @return bool
     */
    public function setStatus(int $userId, int $id, bool $isPreferredId = true) : bool;

    /**
     * Sets the last group ID for a user
     * 
     * @param int $userId The ID of the user to set the last group ID for.
     * @param int $groupId The ID of the group to set as the last group ID.
     * 
     * @return bool True if the last group ID was successfully set, false otherwise.
     */
    public function setLastGroupId(int $userId, int $groupId) : bool;

    /**
     * Sends a friend request from one user to another.
     * 
     * @param int $requesterId The ID of the user sending the request.
     * @param int $receiverId The ID of the user to receive the request.
     * 
     * @return bool True if the friend request was successfully sent, false otherwise.
     */
    public function sendFriendRequest(int $requesterId, int $receiverId) : bool;

    /**
     * Retrieves the friend status of a given requester and receiver
     * 
     * @param int $currentUserId The ID of the current user.
     * @param int $otherUserId The ID of the other user.
     * 
     * @return UsersUsersConnection|null The friend status of the given requester and receiver, or null if it doesn't exist.
     */
    public function getFriendStatus(int $currentUserId, int $otherUserId) : UsersUsersConnection|null;

    /**
     * Accepts a friend request from one user to another.
     * 
     * @param int $userId The ID of the user accepting the request.
     * @param int $requesterId The ID of the user sending the request.
     * 
     * @return bool True if the friend request was successfully accepted, false otherwise.
     */
    public function acceptFriendRequest(int $userId, int $requesterId) : bool;

    /**
     * Declines a friend request from one user to another.
     * 
     * @param int $userId The ID of the user declining the request.
     * @param int $requesterId The ID of the user sending the request.
     * 
     * @return bool True if the friend request was successfully declined, false otherwise.
     */
    public function declineFriendRequest(int $userId, int $requesterId) : bool;

    /**
     * Cancels a friend request from one user to another.
     * 
     * @param int $userId The ID of the user cancelling the request.
     * @param int $receiverId The ID of the user sending the request.
     * 
     * @return bool True if the friend request was successfully cancelled, false otherwise.
     */
    public function cancelFriendRequest(int $userId, int $receiverId) : bool;

    /**
     * Removes a friend from a user.
     * 
     * @param int $userId The ID of the user removing the friend.
     * @param int $friendId The ID of the friend to remove.
     * 
     * @return bool True if the friend was successfully removed, false otherwise.
     */
    public function removeFriend(int $userId, int $friendId) : bool;

    /**
     * Deletes a User record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}