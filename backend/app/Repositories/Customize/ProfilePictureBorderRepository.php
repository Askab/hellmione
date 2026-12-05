<?php

namespace App\Repositories\Customize;

use App\Models\ProfilePictureBorder;
use App\Repositories\Interfaces\Customize\IProfilePictureBorderRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ProfilePictureBorderRepository implements IProfilePictureBorderRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a ProfilePictureBorder query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = ProfilePictureBorder::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all ProfilePictureBorders
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return ProfilePictureBorder::all();
    }
	
	/**
	 * Get all ProfilePictureBorders models in a paginated form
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
	 * Get a ProfilePictureBorder record by id
	 *
	 * @param int $id
	 * @return ProfilePictureBorder
	 */
    public function getById(int $id) : ProfilePictureBorder {

        return ProfilePictureBorder::find($id);
    }
	
	/**
     * Creates a ProfilePictureBorder record
     *
     * @param array $data
     * @return ProfilePictureBorder|null
     */
    public function create(array $data) : ProfilePictureBorder|null {

        $entity = ProfilePictureBorder::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a ProfilePictureBorder record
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
     * Deletes a ProfilePictureBorder record by id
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