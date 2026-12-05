<?php

namespace App\Services\Interfaces\Common;

use App\Models\ProfilePicture;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IProfilePictureService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : ProfilePicture;

    public function create(array $data) : ProfilePicture | null;

    public function update(array $data) : bool;

    public function refresh(array $data) : bool;

    public function delete(int $id) : bool;
}