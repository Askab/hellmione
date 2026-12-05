<?php

namespace App\Repositories\Common;

use App\Models\CoverPicture;
use App\Repositories\Interfaces\Common\ICoverPictureRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class CoverPictureRepository implements ICoverPictureRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a CoverPicture query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = CoverPicture::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all CoverPictures
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return CoverPicture::all();
    }
	
	/**
	 * Get all CoverPictures models in a paginated form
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
	 * Get a CoverPicture record by id
	 *
	 * @param int $id
	 * @return CoverPicture
	 */
    public function getById(int $id) : CoverPicture {

        return CoverPicture::find($id);
    }

    /**
     * Returns a CoverPicture record by type id and type
     *
     * @param int $typeId
     * @param string $type
     * @return CoverPicture | null
     */
    public function getByTypeId(int $typeId, string $type) : CoverPicture | null {

        return CoverPicture
            ::where('cover_pictureable_id', $typeId)
            ->where('cover_pictureable_type', $type)
            ->first();
    }
	
	/**
     * Creates a CoverPicture record
     *
     * @param array $data
     * @return CoverPicture|null
     */
    public function create(array $data) : CoverPicture|null {

        $entity = CoverPicture::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a CoverPicture record
     *
     * @param int $id
     * @param array $data
     * @return bool
     */
    public function update(array $data) : bool {

        $entity = $this->getByTypeId(
            $data['cover_pictureable_id'], 
            $data['cover_pictureable_type']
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
     * Refreshes a CoverPicture record
     *
     * @param array $data
     * @return bool
     */
    public function refresh(array $data) : bool {

        $entity = $this->getByTypeId(
            $data['cover_pictureable_id'], 
            $data['cover_pictureable_type']
        );

        if ($entity !== null) {
            
            $entity->fill($data);
            $entity->save();
            
            return true;
        } else {

            return CoverPicture::create($data) != null;
        }
    }
	
	/**
     * Deletes a CoverPicture record by id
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