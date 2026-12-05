<?php

namespace App\Services\Interfaces\File;

use App\Models\File;

use Illuminate\Http\UploadedFile;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IFileService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : File;

    public function create(array $data) : File | null;

    public function store(UploadedFile $file, string $customPath = ''): array;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;

    public function getFullFilePathForWriting(string $filename) : string;

    public function getFullFilePathForReading(File $fileModel) : string;
}