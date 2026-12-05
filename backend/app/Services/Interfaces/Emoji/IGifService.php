<?php

namespace App\Services\Interfaces\Emoji;

use App\Models\Gif;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IGifService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : Gif;

    public function getFavorites() : SupportCollection;

    /**
     * Retrieves an array of the external ids of the Gifs favorited by the given user id.
     *
     * @param int $userId
     * @return array
     */
    public function getFavoriteExternalIds() : array;

    public function create(array $data) : Gif | null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;

    public function popular() : SupportCollection;

    public function search(string $query) : SupportCollection;

    public function toggleFavorite(array $gifData) : int;
}