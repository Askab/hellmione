<?php

namespace App\Services\Interfaces\Emoji;

use Illuminate\Http\UploadedFile;

use App\Models\CustomEmoji;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ICustomEmojiService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : CustomEmoji|null;

    public function create(array $data) : CustomEmoji | null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;

    /** Uploads the image through the FileService and creates the emoticon. */
    public function createFromUpload(string $name, UploadedFile $image) : CustomEmoji|null;

    /** Uploads a new image through the FileService for an existing emoticon. */
    public function replaceImage(int $id, UploadedFile $image) : bool;
}
