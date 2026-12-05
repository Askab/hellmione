<?php

namespace App\Repositories\Customize;

use App\Models\Theme;
use App\Models\UsersThemesConnection;
use App\Repositories\Interfaces\Customize\IThemeRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ThemeRepository implements IThemeRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a Theme query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = Theme::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

    /**
	 * Get all Themes
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return Theme::all();
    }

    /**
     * Get all Themes which the user has
     * 
     * @param array $parameters
     * @return Collection<int, Theme>
     */
    public function getByUserId(array $parameters = []) : Collection {

        return UsersThemesConnection::where('user_id', $parameters['additional']['userId'])
            ->get()
            ->pluck('theme');
    }

    /**
     * Returns the active theme for the given user id.
     *
     * If the user does not have an active theme, the system theme is returned.
     *
     * @param array $parameters
     * @return Theme The active theme for the given user id.
     */
    public function getUsersActiveTheme(array $parameters = []) : Theme {

        return UsersThemesConnection::where('user_id', $parameters['additional']['userId'])
            ->where('is_active', 1)
            ->limit(1)
            ->get()
            ->first()
            ->theme;
    }
	
	/**
	 * Get all Themes models in a paginated form
	 *
	 * @param array $parameters
	 * @param array $searchData
	 * @return LengthAwarePaginator $searchData
	 */
    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {
		
		$builder = $this->getBuilder($searchData);

        return $builder->paginate($parameters['itemsPerPage']);
    }
	
	/**
	 * Get a Theme record by id
	 *
	 * @param int $id
	 * @return Theme
	 */
    public function getById(int $id) : Theme|null {

        return Theme::find($id);
    }
	
	/**
     * Creates a Theme record
     *
     * @param array $data
     * @return Theme|null
     */
    public function create(array $data) : Theme|null {

        $userId = $data['user_id'];
        unset($data['user_id']);

        $entity = Theme::create($data);

        if($entity){

            //Set the other themes inactive
            UsersThemesConnection::where('user_id', $userId)
                ->where('theme_id', '!=', $entity->id)
                ->update(['is_active' => false]);

            $connectionModel = UsersThemesConnection::create([
                'user_id' => $userId,
                'theme_id' => $entity->id,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            if($connectionModel){

                return $entity;
            } else {

                $entity->delete();
                return null;
            }
        }

        return null;
    }
	
	/**
     * Updates a Theme record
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

                //Set the other themes inactive
                return $this->setActive($id, $data);

			} else {
				return false;
			}
        }
        return false;
    }

    public function setActive(int $id, array $data) : bool {

        //Set the other themes inactive
        UsersThemesConnection::where('user_id', $data['user_id'])
            ->where('theme_id', '!=', $id)
            ->update(['is_active' => false]);

        return UsersThemesConnection::where('user_id', $data['user_id'])
            ->where('theme_id', $id)
            ->update(['is_active' => true]);
    }
	
	/**
     * Deletes a Theme record by id
     *
     * @param int $id
     * @return bool
     */
    public function delete(int $id) : bool {

        $entity = $this->getById($id);

        if (!$entity) {
            return false;
        }

        if($entity && $entity->delete()){

            return true;
        }

        return false;
    }

    public function deleteByUserId(int $id, int $userId) : bool {

        $entity = $this->getById($id);

        if (!$entity || $entity->is_system == true) {
            return false;
        }

        if($entity && $entity->delete()){

            //Delete the connection record
            UsersThemesConnection::where('user_id', $userId)
                ->where('theme_id', $id)
                ->delete();

            //Set the other themes inactive
            UsersThemesConnection::where('user_id', $userId)->get()->each(function($connectionModel){
                
                if($connectionModel->theme->is_system == true){
                    
                    $connectionModel->is_active = true;
                    $connectionModel->save();
                    return;
                }
            });

            return true;
        }

        return false;
    }

    // ── Used by the /api ThemeService methods ────────────────────────────────

    public function getSystemThemes() : Collection {

        return Theme::where('is_system', true)->orderBy('id')->get();
    }

    public function getUserThemes(int $userId) : Collection {

        return Theme::whereIn(
            'id',
            UsersThemesConnection::where('user_id', $userId)->select('theme_id')
        )->orderBy('id')->get();
    }

    public function getActiveThemeId(int $userId) : int|null {

        return UsersThemesConnection::where('user_id', $userId)
            ->where('is_active', true)
            ->value('theme_id');
    }

    public function isConnected(int $userId, int $themeId) : bool {

        return UsersThemesConnection::where('user_id', $userId)
            ->where('theme_id', $themeId)
            ->exists();
    }

    /**
     * Makes the theme the user's only active one, creating the connection if missing
     * (e.g. a system theme the user never had).
     */
    public function activateForUser(int $userId, int $themeId) : bool {

        UsersThemesConnection::where('user_id', $userId)
            ->where('theme_id', '!=', $themeId)
            ->update(['is_active' => false]);

        return UsersThemesConnection::updateOrCreate(
            ['user_id' => $userId, 'theme_id' => $themeId],
            ['is_active' => true]
        ) !== null;
    }

    public function updateContent(int $id, string $name, string $data) : bool {

        return Theme::whereKey($id)->update(['name' => $name, 'data' => $data]) > 0;
    }

    /**
     * Deletes a non-system theme and all its user connections.
     */
    public function deleteWithConnections(int $id) : bool {

        $entity = $this->getById($id);

        if($entity === null || $entity->is_system){
            return false;
        }

        UsersThemesConnection::where('theme_id', $id)->delete();

        return (bool) $entity->delete();
    }
}
