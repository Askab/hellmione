<?php

namespace App\Repositories\Interfaces\Common;

use App\Models\CoverPicture;

use App\Repositories\Interfaces\Common\ICommonRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ICoverPictureRepository {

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
     * Return with a CoverPicture model
     *
     * @param int $id
     * @return CoverPicture
     */
    public function getById(int $id) : CoverPicture;

    /**
     * Returns a CoverPicture record by type id and type
     *
     * @param int $typeId
     * @param string $type
     * @return CoverPicture | null
     */
    public function getByTypeId(int $typeId, string $type) : CoverPicture | null;
	
	/**
     * Creates a new CoverPicture record
     *
     * @param array $data
     * @return CoverPicture|null
     */
    public function create(array $data): CoverPicture|null;

    /**
     * Updates a CoverPicture record
     *
     * @param array $data
     * @return bool
     */
    public function update(array $data): bool;

    /**
     * Refreshes a CoverPicture record by id, or creates a new one if it doesn't exist
     *
     * @param array $data
     * @return bool
     */
    public function refresh(array $data) : bool;

    /**
     * Deletes a CoverPicture record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}