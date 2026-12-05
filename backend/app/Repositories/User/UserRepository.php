<?php

namespace App\Repositories\User;

use App\Models\User;
use App\Models\UserStatus;
use App\Models\UsersUsersConnection;
use App\Repositories\Interfaces\User\IUserRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class UserRepository implements IUserRepository {

	public function __construct() {}
	
	/**
     * Returns a User query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = User::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all Users
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return User::all();
    }
	
	/**
	 * Get all Users models in a paginated form
	 *
	 * @param array $parameters
	 * @param array $searchData
	 * @return LengthAwarePaginator $searchData
	 */
    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {
		
		$builder = $this->getBuilder($searchData);

        return $builder->paginate($parameters['itemsPerPage']);
    }
	
	/**
	 * Get a User record by id
	 *
	 * @param int $id
	 * @return User
	 */
    public function getById(int $id) : User|null {

        $user = User::find($id);

        return $user?->load(['profilePicture.border', 'coverPicture', 'status']);
    }
    
    /**
     * Get a User record by email
     *
     * @param string $email
     * @return User
     */
    public function getByEmail($email) : User|null {

        return User::where('email', $email)->get()->first();
    }

    /**
     * Returns a collection of User statuses
     * 
     * @return Collection
     */
    public function getUserStatuses() : Collection {
        
        return UserStatus::all();
    }

     /**
     * Returns a collection of users that are friends of the given user id
     * 
     * @param int $userId
     * @return SupportCollection
     */
    public function getUsersFriends(int $userId) : SupportCollection {

        return User::find($userId)->friends();
    }

    public function getUsersMutualFriends(int $currentUserId, int $otherUserId) : Collection {

        $mutualFriends = User::where(function($q) use ($currentUserId) {
                // 1. A közös barát legyen az én barátom (bármelyik irányból)
                $q->whereHas('friendsAsRequester', fn($query) => $query->where('receiver_id', $currentUserId))
                ->orWhereHas('friendsAsReceiver', fn($query) => $query->where('requester_id', $currentUserId));
            })
            ->where(function($q) use ($otherUserId) {
                // 2. ÉS legyen a másik fél barátja is (bármelyik irányból)
                $q->whereHas('friendsAsRequester', fn($query) => $query->where('receiver_id', $otherUserId))
                ->orWhereHas('friendsAsReceiver', fn($query) => $query->where('requester_id', $otherUserId));
            })
            ->with(['status', 'profilePicture.border']) // Eager loading, hogy ne legyen N+1 probléma
            ->get();

        return $mutualFriends;
    }

    /**
     * Retrieves a collection of user pending friend requests associated with the given user id.
     *
     * @param int $userId The ID of the user to retrieve the pending friend requests for.
     * @return SupportCollection A collection of user pending friend requests associated with the given user id.
     */
    public function getUsersPendingFriendRequests(int $userId) : SupportCollection {

        return User::find($userId)->pendingFriendRequests();
    }

    /**
     * Retrieves a collection of files associated with the given user id.
     *
     * @param int $userId The ID of the user to retrieve the files for.
     * @return Collection A collection of files associated with the given user id.
     */
    public function getUsersFiles(int $userId) : Collection {

        return User::find($userId)->files()->get();
    }
	
	/**
     * Creates a User record
     *
     * @param array $data
     * @return User|null
     */
    public function create(array $data) : User|null {

        $entity = User::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a User record
     *
     * @param int $id
     * @param array $data
     * @return bool
     */
    public function update(int $id, array $data) : bool {

        $entity = $this->getById($id);

        if ($entity) {
			
            $entity->fill($data);
			
			if($entity->save()){
				
				return true;
			} else {
				return false;
			}
        }
        return false;
    }

    public function updatePassword(int $id, array $data) : bool {

        $entity = $this->getById($id);

        if ($entity) {
            
            $entity->password = $data['new_password'];

            if($entity->save()){
                
                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    public function setStatus(int $userId, int $id, bool $isPreferredId = true) : bool {

        $entity = $this->getById($userId);

        if ($entity) {
            
            $entity->user_status_id = $id;

            if($isPreferredId){
                $entity->user_preferred_status_id = $id;
            }

            if($entity->save()){
                
                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    /**
     * Sets the last group ID for a user
     * 
     * @param int $userId The ID of the user to set the last group ID for.
     * @param int $groupId The ID of the group to set as the last group ID.
     * 
     * @return bool True if the last group ID was successfully set, false otherwise.
     */
    public function setLastGroupId(int $userId, int $groupId) : bool {

        $entity = $this->getById($userId);

        if ($entity) {
            
            $entity->last_group_id = $groupId;

            if($entity->save()){
                
                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    /**
     * Sends a friend request from one user to another.
     * 
     * @param int $requesterId The ID of the user sending the request.
     * @param int $receiverId The ID of the user to receive the request.
     * 
     * @return bool True if the friend request was successfully sent, false otherwise.
     */
    public function sendFriendRequest(int $requesterId, int $receiverId) : bool {
        
        return UsersUsersConnection::create([
            'requester_id' => $requesterId,
            'receiver_id' => $receiverId,
            'is_accepted' => false,
            'created_at' => now(),
            'updated_at' => now()
        ]) == null ? false : true;
    }

    /**
     * Retrieves the friend status of a given requester and receiver
     * 
     * @param int $currentUserId The ID of the current user.
     * @param int $otherUserId The ID of the other user.
     * 
     * @return UsersUsersConnection|null The friend status of the given requester and receiver, or null if it doesn't exist.
     */
    public function getFriendStatus(int $currentUserId, int $otherUserId) : UsersUsersConnection|null {

        $result = UsersUsersConnection::
            where('requester_id', $currentUserId)
            ->where('receiver_id', $otherUserId)
            ->first();
        
        if($result === null){

            $result = UsersUsersConnection::
                where('requester_id', $otherUserId)
                ->where('receiver_id', $currentUserId)
                ->first();
        }

        return $result;
    }

    /**
     * Accepts a friend request from one user to another.
     * 
     * @param int $userId The ID of the user accepting the request.
     * @param int $requesterId The ID of the user sending the request.
     * 
     * @return bool True if the friend request was successfully accepted, false otherwise.
     */
    public function acceptFriendRequest(int $userId, int $requesterId) : bool {
        
        return UsersUsersConnection::
            where('requester_id', $requesterId)->where('receiver_id', $userId)
            ->update([
                'is_accepted' => true,
                'updated_at' => now()
            ]) == null ? false : true;
    }

    /**
     * Declines a friend request from one user to another.
     * 
     * @param int $userId The ID of the user declining the request.
     * @param int $requesterId The ID of the user sending the request.
     * 
     * @return bool True if the friend request was successfully declined, false otherwise.
     */
    public function declineFriendRequest(int $userId, int $requesterId) : bool {

        return UsersUsersConnection::
            where('requester_id', $requesterId)
            ->where('receiver_id', $userId)
            ->delete() == null ? false : true;
    }

    /**
     * Cancels a friend request from one user to another.
     * 
     * @param int $userId The ID of the user cancelling the request.
     * @param int $receiverId The ID of the user sending the request.
     * 
     * @return bool True if the friend request was successfully cancelled, false otherwise.
     */
    public function cancelFriendRequest(int $userId, int $receiverId) : bool {

        return UsersUsersConnection::
            where('requester_id', $userId)
            ->where('receiver_id', $receiverId)
            ->delete() == null ? false : true;
    }

    /**
     * Removes a friend from a user.
     * 
     * @param int $userId The ID of the user removing the friend.
     * @param int $friendId The ID of the friend to remove.
     * 
     * @return bool True if the friend was successfully removed, false otherwise.
     */
    public function removeFriend(int $userId, int $friendId) : bool {

        $result = UsersUsersConnection::
            where('requester_id', $userId)
            ->where('receiver_id', $friendId)
            ->delete() == null ? false : true;

        if($result === false){
            
            $result = UsersUsersConnection::
                where('requester_id', $friendId)
                ->where('receiver_id', $userId)
                ->delete() == null ? false : true;
        }

        return $result;
    }
	
	/**
     * Deletes a User record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id) : bool {

        $entity = $this->getById($id);

        if (!$entity) {
            return false;
        }

        return $entity && $entity->delete();
    }
}