<?php

namespace App\Repositories\Interfaces\File;

use App\Models\File;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IFileRepository extends ICommonRepository {

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a File model
     *
     * @param int $id
     * @return File
     */
    public function getById(int $id) : File|null;
	
	/**
     * Creates a new File record
     *
     * @param array $data
     * @return File|null
     */
    public function create(array $data): File|null;

    /**
     * Updates a File record
     *
     * @param int $id
     * @param array $data
     * @return File
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a File record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}