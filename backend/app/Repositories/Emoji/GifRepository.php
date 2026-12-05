<?php

namespace App\Repositories\Emoji;

use App\Models\Gif;
use App\Models\User;
use App\Models\UsersGifsConnection;
use App\Repositories\Interfaces\Emoji\IGifRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class GifRepository implements IGifRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a Gif query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = Gif::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all Gifs
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return Gif::all();
    }
	
	/**
	 * Get all Gifs models in a paginated form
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
	 * Get a Gif record by id
	 *
	 * @param int $id
	 * @return Gif
	 */
    public function getById(int $id) : Gif {

        return Gif::find($id);
    }

    /**
     * Retrieves a collection of the Gifs favorited by the given user id.
     *
     * @param int $userId
     * @return Collection
     */
    public function getFavorites(int $userId) : Collection {

        return User::find($userId)->favoriteGifs()->get();
    }

    /**
     * Retrieves an array of the external ids of the Gifs favorited by the given user id.
     *
     * @param int $userId
     * @return array
     */
    public function getFavoriteExternalIds(int $userId) : array {

        return User::find($userId)->favoriteGifs()->pluck('external_id')->toArray();
    }
	
	/**
     * Creates a Gif record
     *
     * @param array $data
     * @return Gif|null
     */
    public function create(array $data) : Gif|null {

        $entity = Gif::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a Gif record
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
     * Deletes a Gif record by id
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

    public function toggleFavorite(int $userId, array $gifData) : int {

        // 1. Megkeressük vagy létrehozzuk a GIF-et az adatbázisunkban
        $gif = Gif::firstOrCreate(
            ['external_id' => $gifData['external_id']],
            [
                'url' => $gifData['url'],
                'tiny_url' => $gifData['tiny_url'],
                'title' => $gifData['title']
            ]
        );

        // 2. Hozzáadjuk vagy eltávolítjuk a user kedvencei közül (toggle)
        $result = UsersGifsConnection::where('user_id', $userId)->where('gif_id', $gif->id)->get();

        $status = 0; //Default: deleted

        if($result->count() > 0){
            $result->each->delete();
        } else {
            UsersGifsConnection::create(['user_id' => $userId, 'gif_id' => $gif->id]);
            $status = 1; //Added
        }

        return $status;
    }
}