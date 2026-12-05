<?php

namespace App\Services\Interfaces\Customize;

use App\Models\Nameplate;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;

interface INameplateService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : Nameplate|null;

    public function getByUserId(int $userId) : Nameplate|null;

    /**
     * Uploads the image through the FileService and sets it as the user's nameplate.
     * The previous nameplate image is deleted. Returns null if the upload fails.
     */
    public function setForUser(int $userId, UploadedFile $image) : Nameplate|null;

    /**
     * Removes the user's nameplate and its image. Returns false if there was none.
     */
    public function removeForUser(int $userId) : bool;

    public function create(array $data) : Nameplate|null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;
}
