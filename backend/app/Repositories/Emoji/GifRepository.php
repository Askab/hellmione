<?php

namespace App\Repositories\Emoji;

use App\Models\Gif;
use App\Models\User;
use App\Models\UsersGifsConnection;
use App\Repositories\Interfaces\Emoji\IGifRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class GifRepository implements IGifRepository
{
    public function __construct(

    ) {}

    /**
     * Returns a Gif query builder with category and cover image.
     */
    protected function getBuilder(array $searchData = []): Builder
    {

        $builder = Gif::select();

        if (! empty($searchData) && isset($searchData['query'])) {

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

    /**
     * Get all Gifs
     */
    public function getAll(): Collection
    {

        return Gif::all();
    }

    /**
     * Get all Gifs models in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        $builder = $this->getBuilder($searchData);

        return $builder->paginate($parameters['itemsPerPage']);
    }

    /**
     * Get a Gif record by id
     */
    public function getById(int $id): Gif
    {

        return Gif::find($id);
    }

    /**
     * Retrieves a collection of the Gifs favorited by the given user id.
     */
    public function getFavorites(int $userId): Collection
    {

        // Newest favourite first
        return User::find($userId)->favoriteGifs()->orderByDesc('users_gifs_connections.id')->get();
    }

    /**
     * Retrieves an array of the external ids of the Gifs favorited by the given user id.
     */
    public function getFavoriteExternalIds(int $userId): array
    {

        return User::find($userId)->favoriteGifs()->pluck('external_id')->toArray();
    }

    /**
     * Creates a Gif record
     */
    public function create(array $data): ?Gif
    {

        $entity = Gif::create($data);

        if ($entity) {

            return $entity;
        }

        return null;
    }

    /**
     * Updates a Gif record
     */
    public function update(int $id, array $data): bool
    {

        $entity = $this->getById($id);

        if ($entity) {

            $entity->fill($data);

            if ($entity->save()) {

                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    /**
     * Deletes a Gif record by id
     */
    public function delete(int $id): bool
    {

        $entity = $this->getById($id);

        if (! $entity) {
            return false;
        }

        return $entity && $entity->delete();
    }

    public function addFavorite(int $userId, array $gif): void
    {

        $model = Gif::updateOrCreate(
            ['external_id' => $gif['id']],
            [
                'url' => $gif['url'],
                'tiny_url' => $gif['preview_url'],
                'poster_url' => $gif['poster_url'] ?? null,
                'width' => $gif['width'],
                'height' => $gif['height'],
                'title' => $gif['title'] ?? null,
            ]
        );

        UsersGifsConnection::firstOrCreate(['user_id' => $userId, 'gif_id' => $model->id]);
    }

    public function removeFavorite(int $userId, string $externalId): bool
    {

        $gifId = Gif::where('external_id', $externalId)->value('id');

        return $gifId !== null
            && UsersGifsConnection::where('user_id', $userId)->where('gif_id', $gifId)->delete() > 0;
    }
}
