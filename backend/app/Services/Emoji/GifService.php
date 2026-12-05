<?php

namespace App\Services\Emoji;

use App\Api\Gif\Interfaces\IGifProvider;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Emoji\IGifService;

use App\Models\Gif;
use App\Repositories\Interfaces\Emoji\IGifRepository;

use App\Services\Interfaces\User\IUserService;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;

class GifService implements IGifService {

    public function __construct(
        protected IGifRepository $repository,
        protected IGifProvider $provider,
        protected IUserService $userService,
        protected IConfigService $configService
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : Gif {
        
        return $this->repository->getById($id);
    }

    public function getFavorites() : SupportCollection {

        $userId = $this->userService->getCurrentUser()->id;

        $gifs = $this->repository->getFavorites($userId);

        $gifMeta = [];

        foreach($gifs as $gif){

            $gifMeta[] = [
                'id' => $gif->external_id,
                'file' => [
                    'hd' => [
                        'gif' => [
                            'url' => $gif->url
                        ]
                    ],
                    'sm' => [
                        'gif' => [
                            'url' => $gif->tiny_url
                        ]
                    ]
                ],
                'slug' => $gif->slug,
                'title' => $gif->title
            ];
        }

        return collect($gifMeta);
    }

    public function getFavoriteExternalIds() : array {

        $userId = $this->userService->getCurrentUser()->id;

        return $this->repository->getFavoriteExternalIds($userId);
    }

    public function create(array $data) : Gif|null {

        $model = $this->repository->create($data);

        if($model !== null){
            return $model;
        }

        return null;
    }

    public function update(int $id, array $data) : bool {
        
        if($this->repository->update($id, $data)){

            return true;
        }

        return false;
    }

    public function delete(int $id) : bool {
        
        if($this->repository->delete($id)){

            return true;
        }

        return false;
    }

    public function popular() : SupportCollection {

        $popularGifs = Cache::get('popular_gifs');

        if($popularGifs !== null){
            return $popularGifs;
        }

        $popularGifs = $this->provider->popular();

        Cache::put('popular_gifs', $popularGifs, now()->addHour());

        return $popularGifs;
    }

    public function search(string $query) : SupportCollection {

        $query = urlencode($query);
        
        return $this->provider->search($query);
    }

    public function toggleFavorite(array $gifData) : int {

        $userId = $this->userService->getCurrentUser()->id;

        return $this->repository->toggleFavorite($userId, $gifData);
    }
}