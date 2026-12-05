<?php

namespace App\Repositories\Interfaces\Emoji;

use App\Models\MessageReaction;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IMessageReactionRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a MessageReaction model
     *
     * @param int $id
     * @return MessageReaction
     */
    public function getById(int $id) : MessageReaction;
	
	/**
     * Creates a new MessageReaction record
     *
     * @param array $data
     * @return MessageReaction|null
     */
    public function create(array $data): MessageReaction|null;

    /**
     * Updates a MessageReaction record
     *
     * @param int $id
     * @param array $data
     * @return MessageReaction
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a MessageReaction record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;

    public function toggle(array $data) : MessageReaction;

    /** The user's most used reaction emoji (most used first). */
    public function getFrequentForUser(int $userId, int $limit) : array;
}
