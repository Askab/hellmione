<?php

namespace App\Repositories\Interfaces\Common;

use App\Models\ProfilePicture;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IProfilePictureRepository {

    public function getAll() : Collection;

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a ProfilePicture model
     *
     * @param int $id
     * @return ProfilePicture
     */
    public function getById(int $id) : ProfilePicture;

    /**
     * Returns a ProfilePicture record by type id and type
     *
     * @param int $typeId
     * @param string $type
     * @return ProfilePicture | null
     */
    public function getByTypeId(int $typeId, string $type) : ProfilePicture | null;
	
	/**
     * Creates a new ProfilePicture record
     *
     * @param array $data
     * @return ProfilePicture|null
     */
    public function create(array $data): ProfilePicture|null;

    /**
     * Updates a ProfilePicture record
     *
     * @param array $data
     * @return bool
     */
    public function update(array $data): bool;

    /**
     * Refreshes a ProfilePicture record by id, or creates a new one if it doesn't exist
     *
     * @param array $data
     * @return bool
     */
    public function refresh(array $data) : bool;

    /**
     * Deletes a ProfilePicture record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}