<?php

namespace App\Repositories\Interfaces\Emoji;

use App\Models\CustomEmoji;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ICustomEmojiRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a CustomEmoji model
     *
     * @param int $id
     * @return CustomEmoji
     */
    public function getById(int $id) : CustomEmoji|null;
	
	/**
     * Creates a new CustomEmoji record
     *
     * @param array $data
     * @return CustomEmoji|null
     */
    public function create(array $data): CustomEmoji|null;

    /**
     * Updates a CustomEmoji record
     *
     * @param int $id
     * @param array $data
     * @return CustomEmoji
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a CustomEmoji record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}