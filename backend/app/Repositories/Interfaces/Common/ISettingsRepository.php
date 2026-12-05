<?php

namespace App\Repositories\Interfaces\Common;

use App\Models\Settings;

use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ISettingsRepository extends ICommonRepository {

	/**
     * Return with a Settings model
     *
     * @param int $id
     * @return Settings
     */
    public function getById(int $id) : Settings;

    /**
     * Return with a Settings model
     *
     * @param int $id
     * @return Settings | null
     */
    public function getByUserId(int $id) : Settings | null;
	
	/**
     * Creates a new Settings record
     *
     * @param array $data
     * @return Settings|null
     */
    public function create(array $data): Settings|null;

    /**
     * Updates a Settings record
     *
     * @param int $id
     * @param array $data
     * @return Settings
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a Settings record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool;
}