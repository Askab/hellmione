<?php

namespace App\Repositories\Interfaces\Message;

use App\Models\Message;

use App\Models\MessagePinnedItem;
use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IMessageRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a Message model
     *
     * @param int $id
     * @return Message
     */
    public function getById(int $id) : Message|null;

    /**
     * Returns a collection of Message records that belong to a given group and have a larger id than a given last message id.
     *
     * This function is used for infinite scrolling in the chat.
     *
     * @param int $groupId The ID of the group to get messages from.
     * @param int $timestamp The timestamp to get messages newer than.
     * @return Collection A collection of Message records.
     */
    public function getMessagesByScrolling(int $groupId, int $timestamp): Collection;

    /**
     * Returns an array of MessageReaction records that belong to a given message.
     *
     * The returned array will contain the following keys:
     * - emoji: The emoji of the reaction.
     * - count: The number of users who reacted with the given emoji.
     * - users: An array of User records who reacted with the given emoji.
     *
     * @param int $messageId The ID of the message to get reactions for.
     * @return array An array of MessageReaction records.
     */
    public function getMessageReactions(int $messageId) : array;

    /**
     * Search for messages in a given group that belong to a given user and match a given query.
     *
     * @param int $groupId The ID of the group to search in.
     * @param int $userId The ID of the user to search for.
     * @param string $searchQuery The query to search for.
     *
     * @return Collection A collection of Message records that match the query.
     */
    public function search(int $groupId, int $userId, string $searchQuery) : Collection;

    /**
     * Pins the message
     * 
     * @param array $data
     * @return void
     */
    public function togglePin(array $data) : MessagePinnedItem;

    /**
     * Checks if there are any unseen messages
     *
     * @param int $groupId
     * @param int $userId
     * @return bool
     */
    public function hasAnyUnseenMessages(int $groupId, int $userId): bool;
	
	/**
     * Creates a new Message record
     *
     * @param array $data
     * @return Message|null
     */
    public function create(array $data): Message|null;

    /**
     * Updates a Message record
     *
     * @param int $id
     * @param array $data
     * @return Message
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a Message record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;

    /**
     * Deletes a Message attachment by message id and file_id
     *
     * @param array $data
     * @return bool
     */
    public function deleteAttachment(array $data): bool;

    /**
     * Newest-first page of a group's messages visible to the user, older than $beforeId.
     */
    public function getPageForUser(int $groupId, int $userId, int|null $beforeId, int $limit) : Collection;

    /** Group-level pin: pinning adds the message once, unpinning removes all its pins. */
    public function setPinned(int $messageId, int $groupId, int $userId, bool $pinned) : void;
}
