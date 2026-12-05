<?php

namespace App\Repositories\Interfaces\Customize;

use App\Models\Theme;

use App\Repositories\Interfaces\Common\ICommonRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IThemeRepository extends ICommonRepository {

    /**
     * Get all Themes which the user has
     * 
     * @param array $parameters
     * @return Collection<int, Theme>
     */
    public function getByUserId(array $parameters = []) : Collection;

    /**
     * Returns the active theme for the given user id.
     *
     * If the user does not have an active theme, the system theme is returned.
     *
     * @param array $parameters
     * @return Theme The active theme for the given user id.
     */
    public function getUsersActiveTheme(array $parameters = []) : Theme;

	/**
	* Returns the data in a paginated form
	*
	* @param array $parameters
	* @param array $searchData
	* @return LengthAwarePaginator $searchData
	*/
    public function getAllPaginate(array $parameters, array $searchData) : LengthAwarePaginator;

	/**
     * Return with a Theme model
     *
     * @param int $id
     * @return Theme
     */
    public function getById(int $id) : Theme|null;
	
	/**
     * Creates a new Theme record
     *
     * @param array $data
     * @return Theme|null
     */
    public function create(array $data): Theme|null;

    /**
     * Updates a Theme record
     *
     * @param int $id
     * @param array $data
     * @return Theme
     */
    public function update(int $id, array $data): bool;

    public function setActive(int $id, array $data) : bool;

    /**
     * Deletes a Theme record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;

    public function deleteByUserId(int $id, int $userId) : bool;

    public function getSystemThemes() : Collection;

    public function getUserThemes(int $userId) : Collection;

    public function getActiveThemeId(int $userId) : int|null;

    public function isConnected(int $userId, int $themeId) : bool;

    public function activateForUser(int $userId, int $themeId) : bool;

    public function updateContent(int $id, string $name, string $data) : bool;

    public function deleteWithConnections(int $id) : bool;
}
