<?php

namespace App\Services\Interfaces\Emoji;

use App\Models\CustomEmoji;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ICustomEmojiService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : CustomEmoji;

    public function create(array $data) : CustomEmoji | null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;
}