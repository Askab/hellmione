<?php

namespace App\Repositories\Common;

use App\Models\ProfilePicture;
use App\Repositories\Interfaces\Common\IProfilePictureRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ProfilePictureRepository implements IProfilePictureRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a ProfilePicture query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = ProfilePicture::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all ProfilePictures
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return ProfilePicture::all();
    }
	
	/**
	 * Get all ProfilePictures models in a paginated form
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
	 * Get a ProfilePicture record by id
	 *
	 * @param int $id
	 * @return ProfilePicture
	 */
    public function getById(int $id) : ProfilePicture {

        return ProfilePicture::find($id);
    }

    /**
     * Returns a ProfilePicture record by type id and type
     *
     * @param int $typeId
     * @param string $type
     * @return ProfilePicture | null
     */
    public function getByTypeId(int $typeId, string $type) : ProfilePicture | null {

        return ProfilePicture
            ::where('profile_pictureable_id', $typeId)
            ->where('profile_pictureable_type', $type)
            ->first();
    }
	
	/**
     * Creates a ProfilePicture record
     *
     * @param array $data
     * @return ProfilePicture|null
     */
    public function create(array $data) : ProfilePicture|null {

        $entity = ProfilePicture::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a ProfilePicture record
     *
     * @param array $data
     * @return bool
     */
    public function update(array $data) : bool {

        $entity = $this->getByTypeId(
            $data['profile_pictureable_id'], 
            $data['profile_pictureable_type']
        );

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
     * Refreshes a ProfilePicture record by id, or creates a new one if it doesn't exist
     *
     * @param array $data
     * @return bool
     */
    public function refresh(array $data) : bool {

        $entity = $this->getByTypeId(
            $data['profile_pictureable_id'], 
            $data['profile_pictureable_type']
        );

        if ($entity !== null) {
            
            $entity->fill($data);
            $entity->save();
            
            return true;
        } else {

            return ProfilePicture::create($data) != null;
        }
    }
	
	/**
     * Deletes a ProfilePicture record by id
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