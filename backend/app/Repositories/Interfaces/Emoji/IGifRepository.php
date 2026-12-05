<?php

namespace App\Repositories\Interfaces\Emoji;

use App\Models\Gif;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IGifRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a Gif model
     *
     * @param int $id
     * @return Gif
     */
    public function getById(int $id) : Gif;

    /**
     * Retrieves a collection of the Gifs favorited by the given user id.
     *
     * @param int $userId
     * @return Collection
     */
    public function getFavorites(int $userId) : Collection;

    /**
     * Retrieves an array of the external ids of the Gifs favorited by the given user id.
     *
     * @param int $userId
     * @return array
     */
    public function getFavoriteExternalIds(int $userId) : array;
	
	/**
     * Creates a new Gif record
     *
     * @param array $data
     * @return Gif|null
     */
    public function create(array $data): Gif|null;

    /**
     * Updates a Gif record
     *
     * @param int $id
     * @param array $data
     * @return Gif
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a Gif record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;

    /**
     * Toggle favorite gif for user
     * 
     * @param int $userId
     * @param array $gifData
     * @return int
     */
    public function toggleFavorite(int $userId, array $gifData) : int;
}