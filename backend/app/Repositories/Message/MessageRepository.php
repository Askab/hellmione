<?php

namespace App\Repositories\Message;

use App\Enums\FileKindEnum;
use App\Enums\GroupFileSortEnum;
use App\Enums\UserStatusesEnum;
use App\Models\File;
use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Models\MessagesFilesConnection;
use App\Repositories\Interfaces\Message\IMessageRepository;
use App\Services\Message\MessageSearchText;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class MessageRepository implements IMessageRepository
{
    public function __construct(

    ) {}

    /**
     * Returns a Message query builder with category and cover image.
     */
    protected function getBuilder(array $searchData = []): Builder
    {

        $builder = Message::select();

        if (! empty($searchData) && isset($searchData['query'])) {

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

    /**
     * Get all Messages
     */
    public function getAll(): Collection
    {

        return Message::all();
    }

    /**
     * Get all Messages models in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        $builder = $this->getBuilder($searchData);

        return $builder->paginate($parameters['itemsPerPage']);
    }

    /**
     * Get a Message record by id
     */
    public function getById(int $id): ?Message
    {

        return Message::find($id);
    }

    /**
     * Returns a collection of Message records that belong to a given group and have a larger id than a given last message id.
     *
     * This function is used for infinite scrolling in the chat.
     *
     * @param  int  $groupId  The ID of the group to get messages from.
     * @param  int  $timestamp  The timestamp of the last message to get messages newer than.
     * @return Collection A collection of Message records.
     */
    public function getMessagesByScrolling(int $groupId, int $timestamp): Collection
    {

        return Message::query()
            ->join('groups_users_connections as guc', function ($join) {
                $join->on('messages.group_id', '=', 'guc.group_id')
                    ->where('guc.user_id', auth()->id());
            })
            ->where('messages.group_id', $groupId)
            ->where('messages.created_at', '<=', gmdate('Y-m-d H:i:s', $timestamp))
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
                'mentions.mentionedUser',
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
     * @param  int  $messageId  The ID of the message to get reactions for.
     * @return array An array of MessageReaction records.
     */
    public function getMessageReactions(int $messageId): array
    {

        return Message::find($messageId)->reactionsToArray();
    }

    /**
     * Search for messages in a given group that belong to a given user and match a given query.
     *
     * @param  int  $groupId  The ID of the group to search in.
     * @param  int  $userId  The ID of the user to search for.
     * @param  string  $searchQuery  The query to search for.
     * @return Collection A collection of Message records that match the query.
     */
    public function search(int $groupId, int $userId, string $searchQuery): Collection
    {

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
                'mentions.mentionedUser',
            ])
            ->orderBy('messages.created_at')
            ->get();
    }

    public function togglePin(array $data): MessagePinnedItem
    {

        $pin = MessagePinnedItem::where([
            'message_id' => $data['message_id'],
            'user_id' => $data['user_id'],
            'group_id' => $data['group_id'],
        ]);

        if ($pin->exists()) {
            $pin->delete();

            return new MessagePinnedItem;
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
                'message.reactions',
                'message.replyTo.author.status',
                'message.files',
                'pinnedBy',
            ]);
    }

    /**
     * Checks if there are any unseen messages
     */
    public function hasAnyUnseenMessages(int $groupId, int $userId): bool
    {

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
     */
    public function create(array $data): ?Message
    {

        $entity = Message::create($data);

        if ($entity) {

            // Store mentions
            if (isset($data['mentions']) && is_array($data['mentions'])) {

                $this->handleMentions($entity, $data);
            }

            // Store files
            if (isset($data['files']) && is_array($data['files'])) {

                $this->handleFiles($entity, $data);
            }

            $this->refreshSearchText($entity->id);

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
                'mentions.mentionedUser',
            ]);
        }

        return null;
    }

    /**
     * Updates a Message record
     */
    public function update(int $id, array $data): bool
    {

        $entity = $this->getById($id);

        if ($entity) {

            $entity->fill($data);

            if ($entity->save()) {

                // Store files
                if (isset($data['files']) && is_array($data['files'])) {

                    $this->handleFiles($entity, $data);
                }

                $this->refreshSearchText($entity->id);

                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    /**
     * Deletes a Message record by id
     */
    public function delete(int $id): bool
    {

        $entity = $this->getById($id);

        if (! $entity) {
            return false;
        }

        return $entity && $entity->delete();
    }

    public function deleteAttachment(array $data): bool
    {

        return MessagesFilesConnection::where('message_id', $data['id'])
            ->where('file_id', $data['file_id'])
            ->delete() > 0;
    }

    protected function handleMentions(Message $message, array $data = []): int
    {

        if (! isset($data['mentions']) || ! is_array($data['mentions'])) {

            return $message->mentions()->delete();
        }

        $data['mentions'] = array_map(
            function ($mention) use ($message) {

                return [
                    'message_id' => $message->id,
                    'mentioned_user_id' => $mention,
                ];
            },
            $data['mentions']
        );

        return $message->mentions()->createMany($data['mentions'])->count();
    }

    protected function handleFiles(Message $message, array $data = []): int
    {

        if (! isset($data['files']) || ! is_array($data['files'])) {

            return $message->files()->delete();
        }

        foreach ($data['files'] as $fileId) {

            MessagesFilesConnection::create([
                'message_id' => $message->id,
                'file_id' => $fileId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return $message->files()->count();
    }

    /**
     * One page of a group's messages for the given member, newest first, older than
     * `$beforeId` (id-based paging, so equal timestamps can't repeat or skip messages).
     * Messages the member deleted for themselves (`last_deleted_at`) are excluded.
     */
    public function getPageForUser(int $groupId, int $userId, ?int $beforeId, int $limit): Collection
    {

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
                'mentions',
            ])
            ->get();
    }

    /**
     * Pins are per group: pinning adds the message once, unpinning removes every pin of it.
     */
    public function setPinned(int $messageId, int $groupId, int $userId, bool $pinned): void
    {

        if (! $pinned) {
            MessagePinnedItem::where('message_id', $messageId)->delete();

            return;
        }

        if (! MessagePinnedItem::where('message_id', $messageId)->exists()) {
            MessagePinnedItem::create([
                'message_id' => $messageId,
                'group_id' => $groupId,
                'user_id' => $userId,
            ]);
        }
    }

    /**
     * Base query of the files a member can see in a group.
     */
    protected function groupFilesQuery(int $groupId, int $userId): Builder
    {

        return File::query()
            ->join('messages_files_connections as mfc', 'mfc.file_id', '=', 'files.id')
            ->join('messages', 'messages.id', '=', 'mfc.message_id')
            ->join('groups_users_connections as guc', function ($join) use ($userId) {
                $join->on('messages.group_id', '=', 'guc.group_id')
                    ->where('guc.user_id', $userId);
            })
            ->where('messages.group_id', $groupId)
            ->where(function ($query) {
                $query->whereNull('guc.last_deleted_at')
                    ->orWhereColumn('messages.created_at', '>', 'guc.last_deleted_at');
            });
    }

    public function getGroupFilesForUser(int $groupId, int $userId, array $filters, ?array $after, int $limit): Collection
    {
        $sort = GroupFileSortEnum::tryFrom((string) ($filters['sort'] ?? '')) ?? GroupFileSortEnum::DATE;
        $direction = ($filters['direction'] ?? $sort->defaultDirection()) === 'asc' ? 'asc' : 'desc';
        $expression = $sort->expression();
        $operator = $direction === 'asc' ? '>' : '<';

        $search = trim((string) ($filters['q'] ?? ''));

        return $this->groupFilesQuery($groupId, $userId)
            ->leftJoin('users', 'users.id', '=', 'messages.user_id')
            ->when($search !== '', function ($query) use ($search) {
                // % and _ are literal characters in the user's search
                $like = '%'.addcslashes($search, '%_\\').'%';
                $query->where(fn ($inner) => $inner->where('files.original_name', 'like', $like)
                    ->orWhere(fn ($legacy) => $legacy->whereNull('files.original_name')->where('files.name', 'like', $like)));
            })
            ->when(! empty($filters['ext']), fn ($query) => $query->whereIn('files.ext', $filters['ext']))
            // e.g. only images for the gallery
            ->when(! empty($filters['kind']), fn ($query) => $query->whereIn('files.ext', FileKindEnum::from($filters['kind'])->extensions()))
            ->when(! empty($filters['uploader_id']), fn ($query) => $query->where('messages.user_id', (int) $filters['uploader_id']))
            ->when(! empty($filters['from']), fn ($query) => $query->where('messages.created_at', '>=', Carbon::parse($filters['from'])->startOfDay()))
            ->when(! empty($filters['to']), fn ($query) => $query->where('messages.created_at', '<=', Carbon::parse($filters['to'])->endOfDay()))
            // Rows after the last one of the previous page (same sort value: by link id)
            ->when($after !== null, fn ($query) => $query->whereRaw(
                "({$expression} {$operator} ? OR ({$expression} = ? AND mfc.id {$operator} ?))",
                [$after['value'], $after['value'], $after['id']]
            ))
            ->orderByRaw("{$expression} {$direction}")
            ->orderBy('mfc.id', $direction)
            ->select([
                'files.*',
                'mfc.id as link_id',
                'messages.id as message_id',
                'messages.created_at as sent_at',
                'messages.user_id as author_id',
                'users.name as author_name',
            ])
            ->selectRaw("{$expression} as sort_value")
            ->take($limit)
            ->get();
    }

    public function getGroupFileFacets(int $groupId, int $userId): array
    {

        $extensions = $this->groupFilesQuery($groupId, $userId)
            ->distinct()
            ->orderBy('files.ext')
            ->pluck('files.ext')
            ->map(fn ($ext) => strtolower((string) $ext))
            ->unique()
            ->values()
            ->all();

        $uploaders = $this->groupFilesQuery($groupId, $userId)
            ->join('users', 'users.id', '=', 'messages.user_id')
            ->select('users.id', 'users.name')
            ->distinct()
            ->orderBy('users.name')
            ->get()
            ->map(fn ($row) => ['id' => (int) $row->id, 'name' => $row->name])
            ->all();

        return ['extensions' => $extensions, 'uploaders' => $uploaders];
    }

    public function refreshSearchText(int $messageId): void
    {
        $message = Message::with('files')->find($messageId);

        if ($message === null) {
            return;
        }

        $names = $message->files->map(fn ($file) => $file->original_name ?: preg_replace('/_\d{9,}(?=\.[^.]+$)/', '', basename((string) $file->name)));

        // Not through the model: saving it would touch updated_at (and mark it "edited")
        DB::table('messages')->where('id', $messageId)->update([
            'search_text' => MessageSearchText::build($message->message, $names, $message->gif),
        ]);
    }

    public function getNewerPageForUser(int $groupId, int $userId, int $afterId, int $limit): Collection
    {
        return $this->visibleMessagesQuery($groupId, $userId)
            ->where('messages.id', '>', $afterId)
            ->orderBy('messages.id')
            ->take($limit)
            ->with(self::PAGE_RELATIONS)
            ->get();
    }

    public function searchInGroup(int $groupId, int $userId, array $filters, int $limit): Collection
    {
        $oldestFirst = ($filters['sort'] ?? 'newest') === 'oldest';

        return $this->searchQuery($groupId, $userId, $filters)
            ->when(! empty($filters['cursor']), fn ($query) => $query->where('messages.id', $oldestFirst ? '>' : '<', (int) $filters['cursor']))
            ->orderBy('messages.id', $oldestFirst ? 'asc' : 'desc')
            ->take($limit)
            ->with(self::PAGE_RELATIONS)
            ->get();
    }

    public function countSearchInGroup(int $groupId, int $userId, array $filters): int
    {
        return $this->searchQuery($groupId, $userId, $filters)->count('messages.id');
    }

    /**
     * Relations a message page / search result needs (MessageResource).
     */
    protected const PAGE_RELATIONS = [
        'author.profilePicture.border',
        'author.nameplate',
        'files',
        'replyTo.author',
        'reactions.user',
        'pins',
        'mentions',
    ];

    /**
     * The group's messages the member can see (not before their last_deleted_at).
     */
    protected function visibleMessagesQuery(int $groupId, int $userId): Builder
    {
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
            ->select('messages.*');
    }

    protected function searchQuery(int $groupId, int $userId, array $filters): Builder
    {
        $words = array_slice(preg_split('/\s+/u', trim((string) ($filters['q'] ?? '')), -1, PREG_SPLIT_NO_EMPTY), 0, 10);
        $has = (array) ($filters['has'] ?? []);
        $attachmentOf = fn (array $extensions) => fn ($query) => $query->whereExists(fn ($files) => $files
            ->selectRaw('1')
            ->from('messages_files_connections as mfc')
            ->join('files', 'files.id', '=', 'mfc.file_id')
            ->whereColumn('mfc.message_id', 'messages.id')
            ->when($extensions !== [], fn ($inner) => $inner->whereIn('files.ext', $extensions)));

        return $this->visibleMessagesQuery($groupId, $userId)
            // Normal messages only (not "joined"/"left" notices)
            ->where('messages.type', 1)
            ->tap(function ($query) use ($words) {
                foreach ($words as $word) {
                    // % and _ are literal characters in the user's search
                    $query->where('messages.search_text', 'like', '%'.addcslashes($word, '%_\\').'%');
                }
            })
            ->when(! empty($filters['from']), fn ($query) => $query->where('messages.user_id', (int) $filters['from']))
            ->when(in_array('image', $has, true), $attachmentOf(FileKindEnum::IMAGE->extensions()))
            ->when(in_array('video', $has, true), $attachmentOf(FileKindEnum::VIDEO->extensions()))
            ->when(in_array('file', $has, true), $attachmentOf([]))
            ->when(in_array('link', $has, true), fn ($query) => $query->where('messages.message', 'like', '%<a %'))
            ->when(in_array('gif', $has, true), fn ($query) => $query->where(fn ($gif) => $gif
                ->whereNotNull('messages.gif')
                // GIFs of the old UI were images in the text
                ->orWhere('messages.message', 'like', '%gif-message-thumbnail%')))
            ->when(! empty($filters['during']), fn ($query) => $query->whereBetween('messages.created_at', [
                Carbon::parse($filters['during'])->startOfDay(), Carbon::parse($filters['during'])->endOfDay(),
            ]))
            ->when(! empty($filters['before']), fn ($query) => $query->where('messages.created_at', '<', Carbon::parse($filters['before'])->startOfDay()))
            ->when(! empty($filters['after']), fn ($query) => $query->where('messages.created_at', '>', Carbon::parse($filters['after'])->endOfDay()));
    }

    public function getPinnedForUser(int $groupId, int $userId, int $limit): Collection
    {
        return $this->visibleMessagesQuery($groupId, $userId)
            ->join('message_pinned_items as mpi', function ($join) {
                $join->on('mpi.message_id', '=', 'messages.id')
                    // Older data may hold more pins of one message: the latest counts
                    ->whereRaw('mpi.id = (select max(p.id) from message_pinned_items as p where p.message_id = messages.id)');
            })
            ->leftJoin('users as pinner', 'pinner.id', '=', 'mpi.user_id')
            ->addSelect([
                'mpi.user_id as pinned_by_id',
                'pinner.name as pinned_by_name',
                'mpi.created_at as pinned_at',
            ])
            ->orderByDesc('mpi.created_at')
            ->orderByDesc('mpi.id')
            ->take($limit)
            ->with(self::PAGE_RELATIONS)
            ->get();
    }

    public function syncMentions(int $messageId, array $userIds): void
    {
        DB::transaction(function () use ($messageId, $userIds) {
            DB::table('message_mentions')->where('message_id', $messageId)->delete();
            DB::table('message_mentions')->insert(array_map(fn ($userId) => [
                'message_id' => $messageId,
                'mentioned_user_id' => $userId,
                'created_at' => now(),
                'updated_at' => now(),
            ], array_values(array_unique($userIds))));
        });
    }

    public function onlineUserIds(array $userIds): array
    {
        return DB::table('users')
            ->whereIn('id', $userIds)
            ->where('user_status_id', '!=', UserStatusesEnum::OFFLINE->value)
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }
}
