<?php

namespace App\Services\Customize;

use App\Services\Interfaces\Customize\IProfilePictureBorderService;

use App\Models\ProfilePictureBorder;
use App\Repositories\Interfaces\Customize\IProfilePictureBorderRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ProfilePictureBorderService implements IProfilePictureBorderService {

    public function __construct(
        protected IProfilePictureBorderRepository $repository,
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : ProfilePictureBorder {
        
        return $this->repository->getById($id);
    }

    public function create(array $data) : ProfilePictureBorder|null {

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