<?php

namespace App\Repositories\File;

use App\Models\File;
use App\Repositories\Interfaces\File\IFileRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Contracts\Database\Eloquent\Builder;

class FileRepository implements IFileRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a File query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = File::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all Files
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return File::all();
    }
	
	/**
	 * Get all Files models in a paginated form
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
	 * Get a File record by id
	 *
	 * @param int $id
	 * @return File
	 */
    public function getById(int $id) : File|null {

        return File::find($id);
    }
	
	/**
     * Creates a File record
     *
     * @param array $data
     * @return File|null
     */
    public function create(array $data) : File|null {

        $entity = File::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a File record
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
     * Deletes a File record by id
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