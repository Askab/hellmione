<?php

namespace App\Services\Common;

use App\Services\Interfaces\Common\ISettingsService;

use App\Models\Settings;
use App\Repositories\Interfaces\Common\ISettingsRepository;

use App\Services\Interfaces\User\IUserService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class SettingsService implements ISettingsService {

    public function __construct(
        protected ISettingsRepository $repository,
        protected IUserService $userService
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getById(int $id) : Settings {
        
        return $this->repository->getById($id);
    }

    public function getByUserId(int $id) : Settings {
        
        return $this->repository->getByUserId($id);
    }

    public function set(string $key, string $value) : bool {
        
        $currentUser = $this->userService->getCurrentUser();

        $settings = $this->repository->getByUserId($currentUser->id);

        if($settings === null){

            $settings = $this->create([
                'user_id' => $currentUser->id
            ]);
        }

        $settingData = $settings->assocArray();

        $settingData[$key] = $value;

        return $this->update($settings->id, [
            'settings' => json_encode($settingData)
        ]);
    }

    public function create(array $data) : Settings|null {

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