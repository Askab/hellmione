<?php

namespace App\Services\Customize;

use App\Services\Interfaces\Customize\IThemeService;

use App\Models\Theme;
use App\Repositories\Interfaces\Customize\IThemeRepository;

use App\Services\Interfaces\User\IUserService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ThemeService implements IThemeService {

    public function __construct(
        protected IThemeRepository $repository,
        protected IUserService $userService
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getByUserId() : Collection {

        return $this->repository->getByUserId([
            'additional' => [
                'userId' => $this->userService->getCurrentUser()->id
            ]
        ]);
    }

    public function getUsersActiveTheme() : Theme {

        return $this->repository->getUsersActiveTheme([
            'additional' => [
                'userId' => $this->userService->getCurrentUser()->id
            ]
        ]);
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : Theme {
        
        return $this->repository->getById($id);
    }

    public function create(array $data) : Theme|null {

        $data['user_id'] = $this->userService->getCurrentUser()->id;

        $themeJson = json_decode($data['data'], true);
        $themeJson['is-system'] = false;
        $data['data'] = json_encode($themeJson);

        $model = $this->repository->create($data);

        if($model !== null){
            return $model;
        }

        return null;
    }

    public function update(int $id, array $data) : bool {

        $data['user_id'] = $this->userService->getCurrentUser()->id;

        $themeJson = json_decode($data['data'], true);
        $themeJson['is-system'] = false;
        $data['data'] = json_encode($themeJson);
        
        if($this->repository->update($id, $data)){

            return true;
        }

        return false;
    }

    public function setActive(int $id) : bool {

        return $this->repository->setActive($id, [
            'user_id' => $this->userService->getCurrentUser()->id
        ]);
    }

    public function delete(int $id) : bool {
        
        if($this->repository->deleteByUserId($id, $this->userService->getCurrentUser()->id)){

            return true;
        }

        return false;
    }
}