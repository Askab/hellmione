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

    public function getById(int $id) : Theme|null {
        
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

    // ── /api methods (explicit user id, ownership checked) ───────────────────

    public function getAvailableForUser(int $userId) : Collection {

        return $this->repository->getSystemThemes()
            ->concat($this->repository->getUserThemes($userId))
            ->unique('id')
            ->values();
    }

    public function getActiveForUser(int $userId) : Theme|null {

        $activeId = $this->repository->getActiveThemeId($userId);
        $active = $activeId !== null ? $this->repository->getById($activeId) : null;

        // New users have no connection yet: fall back to the first system theme
        return $active ?? $this->repository->getSystemThemes()->first();
    }

    public function activateForUser(int $userId, int $themeId) : bool {

        $theme = $this->repository->getById($themeId);

        if($theme === null || (! $theme->is_system && ! $this->repository->isConnected($userId, $themeId))){
            return false;
        }

        return $this->repository->activateForUser($userId, $themeId);
    }

    public function isEditableByUser(int $userId, int $themeId) : bool {

        $theme = $this->repository->getById($themeId);

        return $theme !== null
            && ! $theme->is_system
            && $this->repository->isConnected($userId, $themeId);
    }

    public function createForUser(int $userId, string $name, array $data) : Theme|null {

        return $this->repository->create([
            'name'    => $name,
            'data'    => $this->encodeThemeData($name, $data),
            'user_id' => $userId,
        ]);
    }

    public function updateForUser(int $userId, int $themeId, string $name, array $data) : bool {

        if(! $this->isEditableByUser($userId, $themeId)){
            return false;
        }

        return $this->repository->updateContent($themeId, $name, $this->encodeThemeData($name, $data))
            && $this->repository->activateForUser($userId, $themeId);
    }

    public function deleteForUser(int $userId, int $themeId) : bool {

        if(! $this->isEditableByUser($userId, $themeId)){
            return false;
        }

        $wasActive = $this->repository->getActiveThemeId($userId) === $themeId;

        if(! $this->repository->deleteWithConnections($themeId)){
            return false;
        }

        $fallback = $this->repository->getSystemThemes()->first();

        if($wasActive && $fallback !== null){
            $this->repository->activateForUser($userId, $fallback->id);
        }

        return true;
    }

    /**
     * Theme settings as stored in `themes.data` (the format the legacy UI reads):
     * { name, is-system, data: { body: {...}, accent-color, ... } }
     */
    protected function encodeThemeData(string $name, array $data) : string {

        $colors = array_values($data['body']['gradient']['colors']);
        $angle = (int) $data['body']['gradient']['angle'];

        return json_encode([
            'name'      => $name,
            'is-system' => false,
            'data'      => [
                'body' => [
                    'animationClass' => $data['body']['animationClass'] ?? '',
                    'gradient'       => ['colors' => $colors, 'angle' => $angle],
                ],
                'accent-color'              => $data['accent-color'],
                'bg-main'                   => $colors[0],
                'bg-main-gradient'          => implode(', ', $colors),
                'bg-main-gradient-angle'    => $angle,
                'bg-main-window'            => $data['bg-main-window'],
                'bg-main-message-container' => $data['bg-main-message-container'],
                'opacity-window'            => (float) ($data['opacity-window'] ?? 1),
                'group-name-color'          => $data['group-name-color'],
                'group-title-color'         => $data['group-title-color'],
                'my-message-color'          => $data['my-message-color'],
                'other-message-color'       => $data['other-message-color'],
                'title-brackets-color'      => $data['title-brackets-color'],
            ],
        ]);
    }
}
