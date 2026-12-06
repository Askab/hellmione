<?php

namespace App\Services\Emoji;

use App\Api\Gif\Interfaces\IGifProvider;
use App\Models\Gif;
use App\Repositories\Interfaces\Emoji\IGifRepository;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Emoji\IGifService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class GifService implements IGifService
{
    // Trending changes slowly; a search is repeated while people type and scroll
    private const TRENDING_TTL_MINUTES = 30;

    private const SEARCH_TTL_MINUTES = 10;

    private const CATEGORIES_TTL_HOURS = 24;

    public function __construct(
        protected IGifRepository $repository,
        protected IGifProvider $provider,
        protected IUserService $userService,
        protected IConfigService $configService
    ) {}

    public function getAll(): Collection
    {
        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {
        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id): Gif
    {
        return $this->repository->getById($id);
    }

    public function create(array $data): ?Gif
    {
        return $this->repository->create($data);
    }

    public function update(int $id, array $data): bool
    {
        return $this->repository->update($id, $data);
    }

    public function delete(int $id): bool
    {
        return $this->repository->delete($id);
    }

    public function trending(int $page = 1): array
    {
        return Cache::remember(
            "gifs:trending:{$page}",
            now()->addMinutes(self::TRENDING_TTL_MINUTES),
            fn () => $this->provider->trending($page)
        );
    }

    public function search(string $query, int $page = 1): array
    {
        $query = trim($query);

        return Cache::remember(
            'gifs:search:'.md5(mb_strtolower($query)).":{$page}",
            now()->addMinutes(self::SEARCH_TTL_MINUTES),
            fn () => $this->provider->search($query, $page)
        );
    }

    public function categories(): array
    {
        return Cache::remember('gifs:categories', now()->addHours(self::CATEGORIES_TTL_HOURS), function () {
            $tiles = [];

            foreach ((array) $this->configService->getConfigValue('api.klipy.categories') as $term) {
                $first = $this->provider->search($term, 1, 1)['items'][0] ?? null;

                $tiles[] = [
                    'term' => $term,
                    'preview_url' => $first['preview_url'] ?? null,
                    'poster_url' => $first['poster_url'] ?? null,
                ];
            }

            return $tiles;
        });
    }

    public function favorites(int $userId): array
    {
        return $this->repository->getFavorites($userId)
            ->map(fn (Gif $gif) => [
                'id' => $gif->external_id,
                'title' => (string) $gif->title,
                'url' => $gif->url,
                'preview_url' => $gif->tiny_url ?: $gif->url,
                'poster_url' => $gif->poster_url,
                // Favourites saved by the old UI have no size: square tiles
                'width' => (int) ($gif->width ?: 1),
                'height' => (int) ($gif->height ?: 1),
            ])
            ->values()
            ->all();
    }

    public function addFavorite(int $userId, array $gif): void
    {
        $this->repository->addFavorite($userId, $gif);
    }

    public function removeFavorite(int $userId, string $externalId): void
    {
        $this->repository->removeFavorite($userId, $externalId);
    }
}
