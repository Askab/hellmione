<?php

namespace App\Services\Interfaces\Customize;

use App\Models\ProfilePictureBorder;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IProfilePictureBorderService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : ProfilePictureBorder;

    public function create(array $data) : ProfilePictureBorder | null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;
}