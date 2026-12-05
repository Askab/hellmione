<?php

namespace App\Services\Emoji;

use App\Services\Interfaces\Emoji\ICustomEmojiService;

use App\Models\CustomEmoji;
use App\Repositories\Interfaces\Emoji\ICustomEmojiRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class CustomEmojiService implements ICustomEmojiService {

    public function __construct(
        protected ICustomEmojiRepository $repository,
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : CustomEmoji {
        
        return $this->repository->getById($id);
    }

    public function create(array $data) : CustomEmoji|null {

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
}