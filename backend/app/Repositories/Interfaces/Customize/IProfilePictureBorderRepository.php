<?php

namespace App\Repositories\Interfaces\Customize;

use App\Models\ProfilePictureBorder;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IProfilePictureBorderRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a ProfilePictureBorder model
     *
     * @param int $id
     * @return ProfilePictureBorder
     */
    public function getById(int $id) : ProfilePictureBorder;
	
	/**
     * Creates a new ProfilePictureBorder record
     *
     * @param array $data
     * @return ProfilePictureBorder|null
     */
    public function create(array $data): ProfilePictureBorder|null;

    /**
     * Updates a ProfilePictureBorder record
     *
     * @param int $id
     * @param array $data
     * @return ProfilePictureBorder
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a ProfilePictureBorder record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}