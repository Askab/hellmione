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

    public function getById(int $id) : Theme|null;

    public function create(array $data) : Theme | null;

    public function update(int $id, array $data) : bool;

    public function setActive(int $id) : bool;

    public function delete(int $id) : bool;

    // /api methods: explicit user id, ownership checked

    /** System themes and the user's own themes. */
    public function getAvailableForUser(int $userId) : Collection;

    /** The user's active theme, or the first system theme if none is set. */
    public function getActiveForUser(int $userId) : Theme|null;

    /** Activates a system theme or one of the user's own themes. */
    public function activateForUser(int $userId, int $themeId) : bool;

    /** True if the theme is the user's own (not a system theme). */
    public function isEditableByUser(int $userId, int $themeId) : bool;

    /** Creates a theme for the user and makes it active. */
    public function createForUser(int $userId, string $name, array $data) : Theme|null;

    public function updateForUser(int $userId, int $themeId, string $name, array $data) : bool;

    /** Deletes one of the user's own themes; falls back to the first system theme if it was active. */
    public function deleteForUser(int $userId, int $themeId) : bool;
}
