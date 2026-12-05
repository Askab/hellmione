<?php

namespace App\Repositories\Common;

use App\Models\Settings;
use App\Models\UsersThemesConnection;
use App\Repositories\Interfaces\Common\ISettingsRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class SettingsRepository implements ISettingsRepository {

	public function __construct() {}

	/**
	 * Get all Settings
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return Settings::all();
    }
	
	/**
	 * Get a Settings record by id
	 *
	 * @param int $id
	 * @return Settings
	 */
    public function getById(int $id) : Settings {

        return Settings::find($id);
    }

    /**
     * Return with a Settings model
     *
     * @param int $id
     * @return Settings|null
     */
    public function getByUserId(int $id) : Settings|null {

        return Settings::where('user_id', $id)->first();
    }
	
	/**
     * Creates a Settings record
     *
     * @param array $data
     * @return Settings|null
     */
    public function create(array $data) : Settings|null {

        $entity = Settings::create($data);

        if($entity){

            /**
             * Default themes TODO
             */
            UsersThemesConnection::create([
                'user_id' => $data['user_id'],
                'theme_id' => 1, // Default system theme
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            UsersThemesConnection::create([
                'user_id' => $data['user_id'],
                'theme_id' => 2, // Default system theme
                'is_active' => false,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a Settings record
     *
     * @param int $id
     * @param array $data
     * @return bool
     */
    public function update(int $id, array $data) : bool {

        $entity = $this->getById($id);

        if ($entity) {
			
            $entity->fill($data);
			
			if($entity->save()){
				
				return true;
			} else {
				return false;
			}
        }
        return false;
    }
	
	/**
     * Deletes a Settings record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id) : bool {

        $entity = $this->getById($id);

        if (!$entity) {
            return false;
        }

        return $entity && $entity->delete();
    }
}