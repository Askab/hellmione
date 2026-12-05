<?php

namespace App\Services\Interfaces\Common;

use App\Models\CoverPicture;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ICoverPictureService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : CoverPicture;

    public function create(array $data) : CoverPicture | null;

    public function update(array $data) : bool;

    public function refresh(array $data) : bool;

    public function delete(int $id) : bool;
}