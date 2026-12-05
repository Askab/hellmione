<?php

namespace App\Repositories\Message;

use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Models\MessagesFilesConnection;
use App\Repositories\Interfaces\Message\IMessageRepository;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

class MessageRepository implements IMessageRepository {

	public function __construct(
		
    ) {}
	
	/**
     * Returns a Message query builder with category and cover image.
     *
     * @return Builder
     */
    protected function getBuilder(array $searchData = []) : Builder {
        
        $builder = Message::select();

        if(! empty($searchData) && isset($searchData['query'])){

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

	/**
	 * Get all Messages
	 *
	 * @return Collection
	 */
    public function getAll() : Collection {

        return Message::all();
    }
	
	/**
	 * Get all Messages models in a paginated form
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
	 * Get a Message record by id
	 *
	 * @param int $id
	 * @return Message
	 */
    public function getById(int $id) : Message|null {

        return Message::find($id);
    }

    /**
     * Returns a collection of Message records that belong to a given group and have a larger id than a given last message id.
     *
     * This function is used for infinite scrolling in the chat.
     *
     * @param int $groupId The ID of the group to get messages from.
     * @param int $timestamp The timestamp of the last message to get messages newer than.
     * @return Collection A collection of Message records.
     */
    public function getMessagesByScrolling(int $groupId, int $timestamp): Collection {

        return Message::query()
            ->join('groups_users_connections as guc', function ($join) {
                $join->on('messages.group_id', '=', 'guc.group_id')
                    ->where('guc.user_id', auth()->id());
            })
            ->where('messages.group_id', $groupId)
            ->where('messages.created_at', '<=', gmdate("Y-m-d H:i:s", $timestamp))
            ->where(function ($query) {
                $query->whereNull('guc.last_deleted_at')
                    ->orWhereColumn('messages.created_at', '>', 'guc.last_deleted_at');
            })
            ->orderByDesc('messages.created_at')
            ->select('messages.*')
            ->take(config('pagination.messages.per-request'))
            ->with([
                'author.status',
                'author.profilePicture.border',
                'author.coverPicture',
                'files',
                'group',
                'group.latestMessage',
                'reactions',
                'replyTo.author.status',
                'replyTo.author.profilePicture.border', 
                'mentions.mentionedUser'
            ])
            ->get();
    }

    /**
     * Returns an array of MessageReaction records that belong to a given message.
     *
     * The returned array will contain the following keys:
     * - emoji: The emoji of the reaction.
     * - count: The number of users who reacted with the given emoji.
     * - users: An array of User records who reacted with the given emoji.
     *
     * @param int $messageId The ID of the message to get reactions for.
     * @return array An array of MessageReaction records.
     */
    public function getMessageReactions(int $messageId) : array {

        return Message::find($messageId)->reactionsToArray();
    }

    /**
     * Search for messages in a given group that belong to a given user and match a given query.
     *
     * @param int $groupId The ID of the group to search in.
     * @param int $userId The ID of the user to search for.
     * @param string $searchQuery The query to search for.
     *
     * @return Collection A collection of Message records that match the query.
     */
    public function search(int $groupId, int $userId, string $searchQuery) : Collection {

        return Message::query()
            ->join('groups_users_connections as guc', function ($join) use ($userId) {
                $join->on('messages.group_id', '=', 'guc.group_id')
                    ->where('guc.user_id', $userId);
            })
            ->where('messages.group_id', $groupId)
            ->where(function ($query) {
                $query->whereNull('guc.last_deleted_at')
                    ->orWhereColumn('messages.created_at', '>', 'guc.last_deleted_at');
            })
            ->where('messages.message', 'LIKE', "%{$searchQuery}%")
            ->select('messages.*')
            ->take(config('pagination.messages.per-request'))
            ->with([
                'author.status',
                'author.profilePicture.border',
                'author.coverPicture',
                'files',
                'group',
                'group.latestMessage',
                'reactions',
                'replyTo.author.status',
                'mentions.mentionedUser'
            ])
            ->orderBy('messages.created_at')
            ->get();
    }

    public function togglePin(array $data) : MessagePinnedItem {
        
        $pin = MessagePinnedItem::where([
            'message_id' => $data['message_id'],
            'user_id' => $data['user_id'],
            'group_id' => $data['group_id'],
        ]);

        if ($pin->exists()) {
            $pin->delete();
            return new MessagePinnedItem();
        }

        return MessagePinnedItem::create([
            'message_id' => $data['message_id'],
            'user_id' => $data['user_id'],
            'group_id' => $data['group_id'],
        ])
        ->load([ 
            'message.author.status',
            'message.author.profilePicture.border', 
            'message.author.coverPicture',
            'message.reactions' ,
            'message.replyTo.author.status',
            'message.files',
            'pinnedBy'
        ]);
    }

    /**
     * Checks if there are any unseen messages
     *
     * @param int $groupId
     * @param int $userId
     * @return bool
     */
    public function hasAnyUnseenMessages(int $groupId, int $userId): bool {

        return Message::where('group_id', $groupId)
            ->where('user_id', '!=', $userId)
            ->whereRaw('
                created_at > (SELECT IFNULL(groups_users_connections.last_read_at, "1970-01-01 00:00:00") 
                                AS last_read_at FROM groups_users_connections WHERE group_id = ? AND user_id = ?)
            ', [$groupId, $userId])
            ->exists();
    }
	
	/**
     * Creates a Message record
     *
     * @param array $data
     * @return Message|null
     */
    public function create(array $data) : Message|null {

        $entity = Message::create($data);

        if($entity){

            //Store mentions
            if(isset($data['mentions']) && is_array($data['mentions'])){

                $this->handleMentions($entity, $data);
            }

            //Store files
            if(isset($data['files']) && is_array($data['files'])){

                $this->handleFiles($entity, $data);
            }

            return $entity->load([
                'author.status',
                'author.profilePicture.border',
                'author.coverPicture',
                'files', 
                'group' => function ($query) {
                    $query->withCount('members');
                },
                'group.latestMessage',
                'group.profilePicture',
                'replyTo.author.status',
                'mentions.mentionedUser'
            ]);
        }

        return null;
    }
	
	/**
     * Updates a Message record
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

                //Store files
                if(isset($data['files']) && is_array($data['files'])){

                    $this->handleFiles($entity, $data);
                }
				
				return true;
			} else {
				return false;
			}
        }
        return false;
    }
	
	/**
     * Deletes a Message record by id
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

    public function deleteAttachment(array $data): bool {
        
        return MessagesFilesConnection::
            where('message_id', $data['id'])
            ->where('file_id', $data['file_id'])
            ->delete() > 0;
    }

    protected function handleMentions(Message $message, array $data = []) : int {

        if(! isset($data['mentions']) || ! is_array($data['mentions'])){
            
            return $message->mentions()->delete();
        }

        $data['mentions'] = array_map(
            function($mention) use ($message) {

                return [
                    'message_id' => $message->id,
                    'mentioned_user_id' => $mention
                ];
            }, 
            $data['mentions']
        );

        return $message->mentions()->createMany($data['mentions'])->count();
    }

    protected function handleFiles(Message $message, array $data = []) : int {

        if(! isset($data['files']) || ! is_array($data['files'])){
            
            return $message->files()->delete();
        }

        foreach($data['files'] as $fileId){

            MessagesFilesConnection::create([
                'message_id' => $message->id,
                'file_id' => $fileId,
                'created_at' => now(),
                'updated_at' => now()
            ]);
        }

        return $message->files()->count();
    }

    /**
     * One page of a group's messages for the given member, newest first, older than
     * `$beforeId` (id-based paging, so equal timestamps can't repeat or skip messages).
     * Messages the member deleted for themselves (`last_deleted_at`) are excluded.
     */
    public function getPageForUser(int $groupId, int $userId, int|null $beforeId, int $limit) : Collection {

        return Message::query()
            ->join('groups_users_connections as guc', function ($join) use ($userId) {
                $join->on('messages.group_id', '=', 'guc.group_id')
                    ->where('guc.user_id', $userId);
            })
            ->where('messages.group_id', $groupId)
            ->when($beforeId !== null, fn ($query) => $query->where('messages.id', '<', $beforeId))
            ->where(function ($query) {
                $query->whereNull('guc.last_deleted_at')
                    ->orWhereColumn('messages.created_at', '>', 'guc.last_deleted_at');
            })
            ->orderByDesc('messages.id')
            ->select('messages.*')
            ->take($limit)
            ->with([
                'author.profilePicture.border',
                'author.nameplate',
                'files',
                'replyTo.author',
                'reactions.user',
                'pins',
            ])
            ->get();
    }

    /**
     * Pins are per group: pinning adds the message once, unpinning removes every pin of it.
     */
    public function setPinned(int $messageId, int $groupId, int $userId, bool $pinned) : void {

        if(! $pinned){
            MessagePinnedItem::where('message_id', $messageId)->delete();
            return;
        }

        if(! MessagePinnedItem::where('message_id', $messageId)->exists()){
            MessagePinnedItem::create([
                'message_id' => $messageId,
                'group_id'   => $groupId,
                'user_id'    => $userId,
            ]);
        }
    }
}
