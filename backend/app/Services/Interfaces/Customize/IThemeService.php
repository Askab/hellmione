<?php

namespace App\Services\Interfaces\Customize;

use App\Models\Theme;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IThemeService {

    public function getAll() : Collection;

    /**
     * Get all Themes which the user has
     * 
     * @return Collection<int, Theme>
     */
    public function getByUserId() : Collection;

    /**
     * Returns the active theme for the given user id.
     *
     * If the user does not have an active theme, the system theme is returned.
     *
     * @return Theme The active theme for the given user id.
     */
    public function getUsersActiveTheme() : Theme;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : Theme;

    public function create(array $data) : Theme | null;

    public function update(int $id, array $data) : bool;

    public function setActive(int $id) : bool;

    public function delete(int $id) : bool;
}