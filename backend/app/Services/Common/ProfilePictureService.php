<?php

namespace App\Services\Common;

use App\Services\Interfaces\Common\IProfilePictureService;

use App\Models\ProfilePicture;
use App\Repositories\Interfaces\Common\IProfilePictureRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProfilePictureService implements IProfilePictureService {

    public function __construct(
        protected IProfilePictureRepository $repository,
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : ProfilePicture {
        
        return $this->repository->getById($id);
    }

    public function create(array $data) : ProfilePicture|null {

        $model = $this->repository->create($data);

        if($model !== null){
            return $model;
        }

        return null;
    }

    public function update(array $data) : bool {
        
        if($this->repository->update($data)){

            return true;
        }

        return false;
    }

    public function refresh(array $data) : bool {
        
        if($this->repository->refresh($data)){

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