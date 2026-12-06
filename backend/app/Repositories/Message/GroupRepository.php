<?php

namespace App\Repositories\Message;

use App\Enums\GroupTypeEnum;
use App\Models\Group;
use App\Models\GroupsUsersConnection;
use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Models\User;
use App\Repositories\Interfaces\Message\IGroupRepository;
use DB;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;

class GroupRepository implements IGroupRepository
{
    public function __construct(

    ) {}

    /**
     * Returns a Group query builder with category and cover image.
     *
     * @return Group
     */
    protected function getBuilder(array $searchData = []): Builder
    {

        $builder = Group::selectRaw('groups.*');

        if (! empty($searchData) && isset($searchData['query'])) {

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

    /**
     * Prepares a Group query builder with category, cover image and unread message count.
     * This builder is used to return groups with unread message count.
     */
    protected function getGroupPreparedBuilder(array $parameters, array $searchData = []): Builder
    {

        $builder = Group::selectRaw('`groups`.*');

        $builder->whereHas('members', function ($query) use ($parameters) {

            $query->where('groups_users_connections.user_id', $parameters['additional']['userId']);
        });

        /**
         * Add the unread message count to the groups
         */
        $builder->withCount([
            'messages as unread_count' => function ($query) use ($parameters) {

                $query
                    ->where('messages.user_id', '!=', $parameters['additional']['userId'])
                    ->whereRaw("
                        messages.created_at >
                        (
                            SELECT IFNULL(groups_users_connections.last_read_at, '1970-01-01 00:00:00') 
                                AS last_read_at
                            FROM groups_users_connections
                            WHERE groups_users_connections.group_id = messages.group_id
                            AND groups_users_connections.user_id = ?
                        )
                    ", [$parameters['additional']['userId']]);
            },
        ]);

        /**
         * Add the unread message mentions count to the groups
         */
        $builder->withCount([
            'messages as unread_mentions_count' => function ($query) use ($parameters) {

                $query
                    ->where('messages.user_id', '!=', $parameters['additional']['userId'])
                    ->whereHas('mentions', function ($query) use ($parameters) {
                        $query->where('message_mentions.mentioned_user_id', $parameters['additional']['userId']);
                    })
                    ->whereRaw("
                        messages.created_at >
                        (
                            SELECT IFNULL(groups_users_connections.last_read_at, '1970-01-01 00:00:00') 
                                AS last_read_at
                            FROM groups_users_connections
                            WHERE groups_users_connections.group_id = messages.group_id
                            AND groups_users_connections.user_id = ?
                        )
                    ", [$parameters['additional']['userId']]);
            },
        ]);

        $builder->withCount('members');

        /**
         * Order by the groups's last message
         */
        $builder->withMax('messages', 'created_at');

        $builder->join('groups_users_connections', 'groups_users_connections.group_id', '=', 'groups.id');
        $builder->where('groups_users_connections.user_id', $parameters['additional']['userId']);

        $builder->orderByRaw('groups_users_connections.pinned_at IS NOT NULL DESC');
        $builder->orderByDesc('messages_max_created_at');

        $builder->selectRaw('
            groups_users_connections.pinned_at as pinned_at,
            groups_users_connections.muted_until as muted_until,
            groups_users_connections.last_read_at as last_read_at,
            groups_users_connections.last_deleted_at as last_deleted_at
             ');

        return $builder;
    }

    /**
     * Get all Groups
     */
    public function getAll(): Collection
    {

        return Group::all();
    }

    /**
     * Get all groups which the user is a part of.
     *
     * This function will return all groups which the user is a part of, along with the count of members and the user's profile picture.
     *
     * @param  array  $parameters  The parameters to filter the groups by.
     * @return Collection A collection of groups.
     */
    public function getUsersGroups(array $parameters): Collection
    {

        return Group::whereHas('members', function ($query) use ($parameters) {

            $query->where('groups_users_connections.user_id', $parameters['additional']['userId']);
        })
            ->withCount('members')
            ->with(['latestMessage.author', 'latestMessage.mentions', 'members.profilePicture.border'])
            ->where('type', GroupTypeEnum::GROUP->value)
            ->get();
    }

    /**
     * Get all Groups models in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        $builder = $this->getGroupPreparedBuilder($parameters, $searchData);

        return $builder->paginate($parameters['itemsPerPage']);
    }

    /**
     * Get all groups which the user is a part of
     */
    public function getAllByUserId(array $parameters, array $searchData = []): Collection
    {

        $builder = $this->getGroupPreparedBuilder($parameters, $searchData);
        $builder->with('latestMessage.mentions', 'latestMessage.files', 'latestMessage.author');

        return $builder->get();
    }

    /**
     * Get a Group record by id
     */
    public function getById(int $id, array $parameters = []): ?Group
    {

        return Group::where('id', $id)
            ->whereHas('members', function ($query) use ($parameters) {

                $query->where('groups_users_connections.user_id', $parameters['additional']['userId']);
            })
            // Where my unread messages start (the "New messages" line)
            ->addSelect(['last_read_at' => GroupsUsersConnection::select('last_read_at')
                ->whereColumn('group_id', 'groups.id')
                ->where('user_id', $parameters['additional']['userId'])
                ->limit(1),
            ])
            ->withCount('members')
            ->with(['latestMessage.mentions', 'members.profilePicture.border'])
            ->get()
            ->first();
    }

    /**
     * Retrieves a group by the given member IDs.
     *
     * This function will return a group if all the given member IDs are part of the group.
     *
     * @param  array  $memberIds  The IDs of the members to retrieve the group by.
     * @return Group|null The retrieved group or null if none was found.
     */
    public function getGroupByMemberIds(array $memberIds): ?Group
    {

        $sql = <<<'SQL'
            SELECT * FROM(
                SELECT 
                g.id, 
                (SELECT COUNT(user_id) FROM groups_users_connections WHERE group_id=g.id) AS member_count 
                FROM `groups` g 
                INNER JOIN 
                    (
                        SELECT group_id AS join_group_id 
                        FROM `groups_users_connections` 
                        WHERE user_id IN (?) 
                        GROUP BY group_id
                    ) 
                AS g_temp 
                    ON g.id = g_temp.join_group_id
            ) AS temp
            WHERE member_count = ?;

            SQL;

        $result = DB::select($sql, [implode(',', $memberIds), count($memberIds)]);

        if (empty($result)) {
            return null;
        }

        $groupId = $result[0]->id;

        return $this->getById($groupId, ['additional' => ['userId' => end($memberIds)]]);
    }

    /**
     * Retrieves a group by given data or creates a new group if it doesn't exist.
     *
     * @param  array  $data  The data to create or retrieve the group with.
     * @param  mixed  $memberIds  The IDs of the members to add to the group.
     * @return Group|null The retrieved or created group.
     */
    public function getOrCreateGroup(array $data, array $memberIds): ?Group
    {

        $group = $this->getGroupByMemberIds($memberIds);

        if ($group) {

            // We need to reload the group to get the latest data and relations
            return $group;
        }

        $group = Group::create($data);

        if ($group) {

            $group->members()->attach($memberIds);

            return $this->getById($group->id, ['additional' => ['userId' => end($memberIds)]]);
        }

        return null;
    }

    public function getMutualGroups(int $currentUserId, int $otherUserId): Collection
    {

        return Group::where('type', GroupTypeEnum::GROUP->value) // Csak a csoportok
            ->whereHas('members', function ($query) use ($currentUserId) {
                $query->where('groups_users_connections.user_id', $currentUserId);
            })
            ->whereHas('members', function ($query) use ($otherUserId) {
                $query->where('groups_users_connections.user_id', $otherUserId);
            })
            ->get();
    }

    /**
     * Creates a new Group with the given data and attaches the given member IDs.
     *
     * @param  array  $data  The data to create the group with.
     * @param  array  $memberIds  The IDs of the members to attach to the group.
     * @return Group|null The created group or null if creation failed.
     */
    public function createGroupWithMembers(array $data, array $memberIds): ?Group
    {

        $group = Group::create($data);

        if ($group) {

            $group->members()->attach($memberIds);

            return $this->getById($group->id, ['additional' => ['userId' => end($memberIds)]]);
        }

        return null;
    }

    /**
     * Retrieves only the ids and names of all groups.
     *
     * @return SupportCollection A collection of group ids and names.
     */
    public function getOnlyGroupIdsAndNames(): SupportCollection
    {

        return Group::select('id', 'name')->get();
    }

    /**
     * Retrieves the members of a given group.
     *
     * @param  int  $id  The ID of the group.
     * @return Collection A collection of group members.
     */
    public function getGroupMembers(int $id): Collection
    {

        return Group::find($id)
            ->members()
            ->get();
    }

    /**
     * Retrieves the user IDs of the members of a given group.
     *
     * @param  int  $id  The ID of the group.
     * @return SupportCollection A collection of user IDs.
     */
    public function getGroupMemberIds(int $id): SupportCollection
    {

        return Group::find($id)
            ->members()
            ->pluck('users.id');
    }

    /**
     * Retrieves the freshest group (Based on the last message).
     *
     * This function will return the freshest group based on the given parameters.
     *
     * @param  array  $parameters  The parameters to filter the groups by.
     * @return Group The freshest group.
     */
    public function getTheFreshestGroup(array $parameters): ?Group
    {

        return $this->getGroupPreparedBuilder($parameters)
            ->with(['latestMessage.mentions', 'members.profilePicture.border'])
            ->first();
    }

    /**
     * Retrieves the users who can join a group (Not members).
     *
     * @return void
     */
    public function getMembersWhoCanJoin(int $groupId): Collection
    {

        $currentUsersFriends = User::find(auth()->user()->id)->friends();
        $memberIds = $this->getGroupMemberIds($groupId);

        return $currentUsersFriends->whereNotIn('id', $memberIds)->values();
    }

    /**
     * Retrieves the number of unread mentions for a given user in a group.
     *
     * This function will return the number of unread mentions for a given user in a group.
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to retrieve the unread mentions count for.
     * @return int The number of unread mentions for the given user in the given group.
     */
    public function getUserMentionCount(int $groupId, int $userId): int
    {

        return DB::select('
            SELECT COUNT(mentioned_user_id) AS unread_mentions_count FROM `message_mentions` 
            INNER JOIN messages ON message_mentions.message_id = messages.id
            INNER JOIN groups_users_connections ON groups_users_connections.group_id = messages.group_id 
            WHERE message_mentions.mentioned_user_id = ?
			AND groups_users_connections.user_id = ?
            AND groups_users_connections.group_id = ?
            AND messages.created_at > groups_users_connections.last_read_at;
        ', [$userId, $userId, $groupId])[0]->unread_mentions_count;
    }

    /**
     * Retrieves the pinned messages of a given group.
     *
     * @return void
     */
    public function getPinnedMessages(array $data): Collection
    {

        return MessagePinnedItem::where([
            'group_id' => $data['group_id'],
        ])
            ->with([
                'message.author.profilePicture.border',
                'message.author.status',
                'message.reactions',
                'message.replyTo.author.profilePicture.border',
                'message.files',
                'pinnedBy',
            ])
            ->orderBy('message_pinned_items.created_at', 'desc')
            ->get();
    }

    /**
     * Retrieves the files of a given group.
     *
     * @param  int  $groupId  The ID of the group.
     * @return Collection A collection of files.
     */
    public function getFiles(int $groupId): Collection
    {

        return Message::where('group_id', $groupId)
            ->whereHas('files')
            ->with(['files', 'author.profilePicture.border', 'author.status'])
            ->get();
    }

    /**
     * Checks if a user is a member of a given group.
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to check.
     * @return bool True if the user is a member of the group, false otherwise.
     */
    public function checkUserIsMember(int $groupId, int $userId): bool
    {

        $group = Group::find($groupId);

        if ($group == null) {

            return false;
        }

        return $group->members()->where('users.id', $userId)->exists();
    }

    /**
     * Creates a Group record
     */
    public function create(array $data): ?Group
    {

        $entity = Group::create($data);

        if ($entity) {

            return $entity;
        }

        return null;
    }

    /**
     * Updates a Group record
     *
     * @todo Refactor
     */
    public function update(int $id, array $data): bool
    {

        $entity = $this->getById($id, ['additional' => ['userId' => auth()->user()->id]]);

        if ($entity) {

            $entity->fill($data);

            if ($entity->save()) {

                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    /**
     * Refreshes the last read at timestamp for a user in a group.
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to refresh the last read at timestamp for.
     * @return bool True if the last read at timestamp was successfully refreshed, false otherwise.
     */
    public function refreshLastReadAt(int $groupId, int $userId): bool
    {

        $group = $this->getById($groupId, ['additional' => ['userId' => $userId]]);

        if (! $group) {
            return false;
        }

        // Az updateExistingPivot kifejezetten a pivot tábla sorait frissíti
        // Első paraméter a kapcsolódó modell ID-ja (user_id), a második a frissítendő adatok
        $group->members()->updateExistingPivot($userId, [
            'last_read_at' => now(), // A date('Y-m-d H:i:s') helyett a Laravel 'now()' segédfüggvénye szebb
        ]);

        return true;
    }

    /**
     * Deletes a Group record by id
     *
     * @todo Refactor
     */
    public function delete(int $id): bool
    {

        $entity = $this->getById($id, ['additional' => ['userId' => auth()->user()->id]]);

        if (! $entity) {
            return false;
        }

        return $entity && $entity->delete();
    }

    /**
     * Deletes all messages for a user in a group.
     *
     * This function will update the last deleted at timestamp for a user in a group.
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to delete messages for.
     * @return bool True if the last deleted at timestamp was successfully updated, false otherwise.
     */
    public function deleteMessages(int $groupId, int $userId): bool
    {

        return GroupsUsersConnection::where('group_id', $groupId)
            ->where('user_id', $userId)
            ->update(['last_deleted_at' => date('Y-m-d H:i:s')]);
    }

    /**
     * Adds a user to the group
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to add.
     * @return bool True if the user was successfully added, false otherwise.
     */
    public function addMember(int $groupId, int $userId): bool
    {

        return GroupsUsersConnection::create([
            'group_id' => $groupId,
            'user_id' => $userId,
            'joined_at' => date('Y-m-d H:i:s'),
            'created_at' => date('Y-m-d H:i:s'),
            'updated_at' => date('Y-m-d H:i:s'),
        ]) == null ? false : true;
    }

    /**
     * Adds many users to the group
     *
     * @return bool True if all users were successfully added, false otherwise.
     */
    public function addMemberMass(int $groupId, array $userIds): bool
    {

        foreach ($userIds as $userId) {

            if ($this->addMember($groupId, $userId) == false) {
                return false;
            }
        }

        return true;
    }

    /**
     * Removes a user from a group.
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to remove from the group.
     * @return bool True if the user was successfully removed, false otherwise.
     */
    public function removeMember(int $groupId, int $userId): bool
    {

        return GroupsUsersConnection::where('group_id', $groupId)
            ->where('user_id', $userId)
            ->delete();
    }

    /**
     * Removes many users from the group
     *
     * @return bool True if all users were successfully removed, false otherwise.
     */
    public function removeMemberMass(int $groupId, array $userIds): bool
    {

        foreach ($userIds as $userId) {

            if ($this->removeMember($groupId, $userId) == false) {
                return false;
            }
        }

        return true;
    }

    public function pinToSidebar(int $groupId, int $userId, bool $action): bool
    {

        $builder = GroupsUsersConnection::where('group_id', $groupId)
            ->where('user_id', $userId);

        if ($action) {
            return $builder->update(['pinned_at' => date('Y-m-d H:i:s')]);
        } else {
            return $builder->update(['pinned_at' => null]);
        }
    }

    public function mute(int $userId, int $groupId, ?\DateTime $mutedUntil): bool
    {

        return GroupsUsersConnection::where('group_id', $groupId)
            ->where('user_id', $userId)
            ->update(['muted_until' => $mutedUntil]);
    }

    /**
     * The user's groups for the SPA sidebar, with counts and only the latest message
     * (respecting the user's last_deleted_at). Unlike getAllByUserId(), it never loads
     * a group's whole history: the latest message id comes from a subquery and those
     * messages are loaded in one query.
     */
    public function getSidebarGroups(int $userId): Collection
    {

        $groups = $this->getGroupPreparedBuilder(['additional' => ['userId' => $userId]])
            ->selectSub(
                Message::query()
                    ->select('messages.id')
                    ->whereColumn('messages.group_id', 'groups.id')
                    ->where(function ($query) {
                        $query->whereNull('groups_users_connections.last_deleted_at')
                            ->orWhereColumn('messages.created_at', '>', 'groups_users_connections.last_deleted_at');
                    })
                    ->orderByDesc('messages.id')
                    ->limit(1),
                'latest_message_id'
            )
            ->with('profilePicture')
            ->get();

        $latest = Message::with('author')
            ->withCount('files')
            ->whereIn('id', $groups->pluck('latest_message_id')->filter())
            ->get()
            ->keyBy('id');

        $groups->each(fn (Group $group) => $group->setRelation('latestMessage', $latest->get($group->latest_message_id)));

        // Only conversations need their members (to show the other user)
        $groups->where('type', GroupTypeEnum::CONVERSATION->value)
            ->load(['members.profilePicture.border', 'members.nameplate']);

        return $groups;
    }

    public function getGroupIdsByUserId(int $userId): array
    {

        return GroupsUsersConnection::where('user_id', $userId)->pluck('group_id')->map(fn ($id) => (int) $id)->all();
    }

    public function findConversation(int $userId, int $otherUserId): ?Group
    {
        return Group::query()
            ->where('type', GroupTypeEnum::CONVERSATION->value)
            ->whereHas('members', fn ($query) => $query->where('groups_users_connections.user_id', $userId))
            ->whereHas('members', fn ($query) => $query->where('groups_users_connections.user_id', $otherUserId))
            ->has('members', '=', 2)
            ->orderBy('id')
            ->first();
    }

    public function createConversation(int $userId, int $otherUserId): Group
    {
        return DB::transaction(function () use ($userId, $otherUserId) {
            // Conversations are shown as the other member: no name of their own
            $group = Group::create(['creator_id' => $userId, 'type' => GroupTypeEnum::CONVERSATION->value, 'name' => '']);

            foreach ([$userId, $otherUserId] as $memberId) {
                GroupsUsersConnection::create(['group_id' => $group->id, 'user_id' => $memberId, 'joined_at' => now()]);
            }

            return $group;
        });
    }

    public function createGroup(int $ownerId, array $data, array $memberIds): Group
    {
        return DB::transaction(function () use ($ownerId, $data, $memberIds) {
            $group = Group::create([
                'creator_id' => $ownerId,
                'type' => GroupTypeEnum::GROUP->value,
                'name' => $data['name'],
                'title' => $data['title'] ?? null,
            ]);

            $this->addMembers($group->id, array_merge([$ownerId], $memberIds));

            return $group;
        });
    }

    public function addMembers(int $groupId, array $userIds): void
    {
        $existing = GroupsUsersConnection::where('group_id', $groupId)->pluck('user_id')->map(fn ($id) => (int) $id)->all();

        foreach (array_unique(array_map('intval', $userIds)) as $userId) {
            if (! in_array($userId, $existing, true)) {
                GroupsUsersConnection::create(['group_id' => $groupId, 'user_id' => $userId, 'joined_at' => now()]);
            }
        }
    }

    public function memberIdsByJoining(int $groupId): array
    {
        return GroupsUsersConnection::where('group_id', $groupId)
            // Rows without a join date (old data) by their id
            ->orderByRaw('joined_at IS NULL, joined_at, id')
            ->pluck('user_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    public function updateDetails(int $groupId, array $data): void
    {
        $changes = array_intersect_key($data, array_flip(['name', 'title']));

        if ($changes !== []) {
            Group::whereKey($groupId)->update($changes);
        }
    }

    public function setOwner(int $groupId, int $userId): void
    {
        Group::whereKey($groupId)->update(['creator_id' => $userId]);
    }

    public function updateMemberSettings(int $groupId, int $userId, array $settings): void
    {
        $changes = array_intersect_key($settings, array_flip(['muted_until', 'pinned_at', 'last_deleted_at']));

        if ($changes !== []) {
            GroupsUsersConnection::where('group_id', $groupId)->where('user_id', $userId)->update($changes);
        }
    }

    public function removeProfilePicture(int $groupId): void
    {
        Group::find($groupId)?->profilePicture()->delete();
    }
}
