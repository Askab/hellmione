<?php

namespace App\Repositories\Interfaces\Emoji;

use App\Models\Gif;
use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IGifRepository extends ICommonRepository
{
    /**
     * Returns the data in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData): LengthAwarePaginator;

    /**
     * Return with a Gif model
     */
    public function getById(int $id): Gif;

    /**
     * Retrieves a collection of the Gifs favorited by the given user id.
     */
    public function getFavorites(int $userId): Collection;

    /**
     * Retrieves an array of the external ids of the Gifs favorited by the given user id.
     */
    public function getFavoriteExternalIds(int $userId): array;

    /**
     * Creates a new Gif record
     */
    public function create(array $data): ?Gif;

    /**
     * Updates a Gif record
     *
     * @return Gif
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a Gif record by id
     */
    public function delete(int $id): bool;

    /**
     * Saves the GIF (by external id) and links it to the user's favourites (idempotent).
     */
    public function addFavorite(int $userId, array $gif): void;

    /**
     * Unlinks a GIF from the user's favourites. Returns whether it was a favourite.
     */
    public function removeFavorite(int $userId, string $externalId): bool;
}
