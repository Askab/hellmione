<?php

namespace App\Repositories\Emoji;

use App\Models\CustomEmoji;
use App\Repositories\Interfaces\Emoji\ICustomEmojiRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Contracts\Database\Eloquent\Builder;

class CustomEmojiRepository implements ICustomEmojiRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a CustomEmoji query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = CustomEmoji::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all CustomEmojis
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return CustomEmoji::with('file')->get();
    }
	
	/**
	 * Get all CustomEmojis models in a paginated form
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
	 * Get a CustomEmoji record by id
	 *
	 * @param int $id
	 * @return CustomEmoji
	 */
    public function getById(int $id) : CustomEmoji|null {

        return CustomEmoji::find($id);
    }
	
	/**
     * Creates a CustomEmoji record
     *
     * @param array $data
     * @return CustomEmoji|null
     */
    public function create(array $data) : CustomEmoji|null {

        $entity = CustomEmoji::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a CustomEmoji record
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
     * Deletes a CustomEmoji record by id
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