<?php

namespace App\Repositories\Emoji;

use App\Models\MessageReaction;
use App\Repositories\Interfaces\Emoji\IMessageReactionRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class MessageReactionRepository implements IMessageReactionRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a MessageReaction query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = MessageReaction::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all MessageReactions
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return MessageReaction::all();
    }
	
	/**
	 * Get all MessageReactions models in a paginated form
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
	 * Get a MessageReaction record by id
	 *
	 * @param int $id
	 * @return MessageReaction
	 */
    public function getById(int $id) : MessageReaction {

        return MessageReaction::find($id);
    }
	
	/**
     * Creates a MessageReaction record
     *
     * @param array $data
     * @return MessageReaction|null
     */
    public function create(array $data) : MessageReaction|null {

        $entity = MessageReaction::create($data);

        if($entity){

            return $entity;
        }

        return null;
    }
	
	/**
     * Updates a MessageReaction record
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
     * Deletes a MessageReaction record by id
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

    /**
     * Toggle a message reaction
     *
     * If a reaction with the given message ID, user ID, and emoji already exists, it is deleted.
     * Otherwise, a new reaction is created with the given data.
     *
     * @param array $data
     * @return MessageReaction
     */
    public function toggle(array $data) : MessageReaction {

         $reaction = MessageReaction::where([
            'message_id' => $data['message_id'],
            'user_id' => $data['user_id'],
        ])
        ->whereRaw('BINARY emoji = ?', [$data['emoji']])
        ->first();

        if ($reaction) {
            $reaction->delete();
            return new MessageReaction();
        }

        return MessageReaction::create([
            'message_id' => $data['message_id'],
            'user_id' => $data['user_id'],
            'emoji' => $data['emoji'],
        ]);
    }

    /**
     * The user's most used reaction emoji, most used first.
     */
    public function getFrequentForUser(int $userId, int $limit) : array {

        return MessageReaction::where('user_id', $userId)
            ->selectRaw('emoji, COUNT(*) as uses, MAX(created_at) as last_used')
            ->groupBy('emoji')
            ->orderByDesc('uses')
            ->orderByDesc('last_used')
            ->limit($limit)
            ->pluck('emoji')
            ->all();
    }
}
