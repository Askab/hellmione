<?php

namespace App\Services\Interfaces\Emoji;

use App\Models\Gif;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IGifService
{
    public function getAll(): Collection;

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator;

    public function getById(int $id): Gif;

    public function create(array $data): ?Gif;

    public function update(int $id, array $data): bool;

    public function delete(int $id): bool;

    /**
     * A page of trending GIFs: ['items' => [GIF…], 'has_next' => bool] (see IGifProvider).
     */
    public function trending(int $page = 1): array;

    public function search(string $query, int $page = 1): array;

    /**
     * The picker's category tiles: [['term', 'preview_url', 'poster_url'], …] (cached for a day).
     */
    public function categories(): array;

    /**
     * The user's favourite GIFs, newest first, in the picker's GIF shape.
     */
    public function favorites(int $userId): array;

    /**
     * Adds a GIF (GifPayload fields) to the user's favourites.
     */
    public function addFavorite(int $userId, array $gif): void;

    public function removeFavorite(int $userId, string $externalId): void;
}
