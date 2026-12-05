<?php

namespace App\Repositories\Interfaces\Customize;

use App\Models\Nameplate;
use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface INameplateRepository extends ICommonRepository {

    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

    public function getById(int $id) : Nameplate|null;

    /**
     * Returns the user's nameplate, or null if the user has none.
     */
    public function getByUserId(int $userId) : Nameplate|null;

    public function create(array $data): Nameplate|null;

    public function update(int $id, array $data): bool;

    /**
     * Creates the user's nameplate or points the existing one to a new file.
     */
    public function refreshForUser(int $userId, int $fileId) : Nameplate;

    public function delete(int $id): bool;
}
