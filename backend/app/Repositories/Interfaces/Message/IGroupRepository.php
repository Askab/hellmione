<?php

namespace App\Repositories\Interfaces\Message;

use App\Models\Group;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;

interface IGroupRepository extends ICommonRepository {

    /**
     * Get all groups which the user is a part of.
     * 
     * This function will return all groups which the user is a part of, along with the count of members and the user's profile picture.
     * 
     * @param array $parameters The parameters to filter the groups by.
     * @return Collection A collection of groups.
     */
    public function getUsersGroups(array $parameters) : Collection;

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

    /**
     * Get all groups which the user is a part of
     * 
     * @param array $parameters
     * @param array $searchData
     * @return Collection
     */
    public function getAllByUserId(array $parameters, array $searchData = []) : Collection;

	/**
     * Return with a Group model
     *
     * @param int $id
     * @param array $parameters
     * @return Group|null
     */
    public function getById(int $id, array $parameters = []) : Group|null;

    /**
     * Retrieves a group by given data or creates a new group if it doesn't exist.
     * 
     * @param array $data The data to create or retrieve the group with.
     * @param array $memberIds The IDs of the members to add to the group.
     * 
     * @return Group|null The retrieved or created group.
     */
    public function getOrCreateGroup(array $data, array $memberIds) : Group|null;

    /**
     * Creates a new Group with the given data and attaches the given member IDs.
     * 
     * @param array $data The data to create the group with.
     * @param array $memberIds The IDs of the members to attach to the group.
     * 
     * @return Group|null The created group or null if creation failed.
     */
    public function createGroupWithMembers(array $data, array $memberIds) : Group|null;

    /**
     * Retrieves the user IDs of the members of a given group.
     * 
     * @param int $id
     * @return void
     */
    public function getGroupMemberIds(int $id) : SupportCollection;

    /**
     * Retrieves the freshest group (Based on the last message).
     *
     * This function will return the freshest group based on the given parameters.
     *
     * @param array $parameters The parameters to filter the groups by.
     * @return Group|null The freshest group.
     */
    public function getTheFreshestGroup(array $parameters) : Group|null;

    /**
     * Retrieves only the ids and names of all groups.
     *
     * @return SupportCollection A collection of group ids and names.
     */
    public function getOnlyGroupIdsAndNames() : SupportCollection;

    /**
     * Retrieves the members of a given group.
     *
     * @param int $id The ID of the group.
     *
     * @return Collection A collection of group members.
     */
    public function getGroupMembers(int $id) : Collection;

    /**
     * Retrieves the users who can join a group (Not members).
     * 
     * @param int $groupId
     * @return void
     */
    public function getMembersWhoCanJoin(int $groupId): Collection;

    /**
     * Retrieves the number of unread mentions for a given user in a group.
     *
     * This function will return the number of unread mentions for a given user in a group.
     *
     * @param int $groupId The ID of the group.
     * @param int $userId The ID of the user to retrieve the unread mentions count for.
     *
     * @return int The number of unread mentions for the given user in the given group.
     */
    public function getUserMentionCount(int $groupId, int $userId) : int;

    /**
     * Retrieves the pinned messages of a given group.
     * 
     * @param array $data
     * @return void
     */
    public function getPinnedMessages(array $data) : Collection;

    /**
     * Gets the files for a specified group
     * @param int $groupId
     * @return void
     */
    public function getFiles(int $groupId) : Collection;

    /**
     * Checks if a user is a member of a given group.
     *
     * @param int $groupId The ID of the group.
     * @param int $userId The ID of the user to check.
     *
     * @return bool True if the user is a member of the group, false otherwise.
     */
    public function checkUserIsMember(int $groupId, int $userId) : bool;

    public function getMutualGroups(int $currentUserId, int $otherUserId) : Collection;
	
	/**
     * Creates a new Group record
     *
     * @param array $data
     * @return Group|null
     */
    public function create(array $data): Group|null;

    /**
     * Updates a Group record
     *
     * @param int $id
     * @param array $data
     * @return Group
     */
    public function update(int $id, array $data): bool;

    /**
     * Refreshes the last read at timestamp for a user in a group.
     *
     * @param int $groupId The ID of the group.
     * @param int $userId The ID of the user to refresh the last read at timestamp for.
     *
     * @return bool True if the last read at timestamp was successfully refreshed, false otherwise.
     */
    public function refreshLastReadAt(int $groupId, int $userId) : bool;

    /**
     * Deletes a Group record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;

    /**
     * Deletes all messages for a user in a group.
     * 
     * This function will update the last deleted at timestamp for a user in a group.
     * 
     * @param int $groupId The ID of the group.
     * @param int $userId The ID of the user to delete messages for.
     *
     * @return bool True if the last deleted at timestamp was successfully updated, false otherwise.
     */
    public function deleteMessages(int $groupId, int $userId) : bool;

    /**
     * Adds a user to the group
     * 
     * @param int $groupId
     * @param int $userId
     * @return void
     */
    public function addMember(int $groupId, int $userId) : bool;

    /**
     * Adds many users to the group
     * @param int $groupId
     * @param array $userIds
     * @return void
     */
    public function addMemberMass(int $groupId, array $userIds) : bool;

    /**
     * Removes a user from a group.
     *
     * @param int $groupId The ID of the group.
     * @param int $userId The ID of the user to remove from the group.
     *
     * @return bool True if the user was successfully removed, false otherwise.
     */
    public function removeMember(int $groupId, int $userId): bool;

    /**
     * Removes many users from the group
     * 
     * @param int $groupId
     * @param array $userIds
     * @return bool True if all users were successfully removed, false otherwise.
     */
    public function removeMemberMass(int $groupId, array $userIds): bool;

    /**
     * Pins or unpins a conversation to the sidebar
     * 
     * @param int $groupId
     * @param int $userId
     * @param bool $action
     * @return bool
     */
    public function pinToSidebar(int $groupId, int $userId, bool $action) : bool;

    /**
     * Mutes a group for a given interval (in minutes)
     * 
     * @param int $userId
     * @param int $groupId
     * @param \DateTime|null $mutedUntil
     * @return bool
     */
    public function mute(int $userId, int $groupId, \DateTime|null $mutedUntil) : bool;

    /**
     * The user's groups for the SPA sidebar: counts, pinned/muted columns and only
     * the latest visible message (with author). Members are loaded for conversations only.
     */
    public function getSidebarGroups(int $userId) : Collection;
}
