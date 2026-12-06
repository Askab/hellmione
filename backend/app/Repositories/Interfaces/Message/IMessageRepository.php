<?php

namespace App\Repositories\Interfaces\Message;

use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IMessageRepository extends ICommonRepository
{
    /**
     * Returns the data in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData): LengthAwarePaginator;

    /**
     * Return with a Message model
     */
    public function getById(int $id): ?Message;

    /**
     * Returns a collection of Message records that belong to a given group and have a larger id than a given last message id.
     *
     * This function is used for infinite scrolling in the chat.
     *
     * @param  int  $groupId  The ID of the group to get messages from.
     * @param  int  $timestamp  The timestamp to get messages newer than.
     * @return Collection A collection of Message records.
     */
    public function getMessagesByScrolling(int $groupId, int $timestamp): Collection;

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
    public function getMessageReactions(int $messageId): array;

    /**
     * Search for messages in a given group that belong to a given user and match a given query.
     *
     * @param  int  $groupId  The ID of the group to search in.
     * @param  int  $userId  The ID of the user to search for.
     * @param  string  $searchQuery  The query to search for.
     * @return Collection A collection of Message records that match the query.
     */
    public function search(int $groupId, int $userId, string $searchQuery): Collection;

    /**
     * Pins the message
     *
     * @return void
     */
    public function togglePin(array $data): MessagePinnedItem;

    /**
     * Checks if there are any unseen messages
     */
    public function hasAnyUnseenMessages(int $groupId, int $userId): bool;

    /**
     * Creates a new Message record
     */
    public function create(array $data): ?Message;

    /**
     * Updates a Message record
     *
     * @return Message
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a Message record by id
     */
    public function delete(int $id): bool;

    /**
     * Deletes a Message attachment by message id and file_id
     */
    public function deleteAttachment(array $data): bool;

    /**
     * Newest-first page of a group's messages visible to the user, older than $beforeId.
     */
    public function getPageForUser(int $groupId, int $userId, ?int $beforeId, int $limit): Collection;

    /** Group-level pin: pinning adds the message once, unpinning removes all its pins. */
    public function setPinned(int $messageId, int $groupId, int $userId, bool $pinned): void;

    /**
     * Files sent in a group that the member can see (respecting their last_deleted_at),
     * sorted by `sort` (GroupFileSortEnum, default date) and `direction`, keyset paged after
     * `$after` (['value' => last sort value, 'id' => last link id]). Filters: q (name), ext[], kind,
     * uploader_id, from/to (Y-m-d, by message date). Rows are File models with extra `link_id`,
     * `sort_value`, `message_id`, `sent_at`, `author_id`, `author_name` attributes.
     */
    public function getGroupFilesForUser(int $groupId, int $userId, array $filters, ?array $after, int $limit): Collection;

    /**
     * The extensions and uploaders ([id, name]) among those files, for the filter lists.
     */
    public function getGroupFileFacets(int $groupId, int $userId): array;

    /**
     * Rebuilds messages.search_text of a message (text, attachment names, GIF title).
     */
    public function refreshSearchText(int $messageId): void;

    /**
     * Messages of a group newer than `$afterId` that the member can see, oldest first.
     */
    public function getNewerPageForUser(int $groupId, int $userId, int $afterId, int $limit): Collection;

    /**
     * Search in a group for a member (respecting last_deleted_at). Filters: q (words, all must
     * match), from (user id), has[] (image|video|file|link|gif), before/after/during (Y-m-d),
     * sort (newest|oldest), cursor (last message id of the previous page).
     */
    public function searchInGroup(int $groupId, int $userId, array $filters, int $limit): Collection;

    /**
     * The number of matches of searchInGroup() (without the cursor).
     */
    public function countSearchInGroup(int $groupId, int $userId, array $filters): int;

    /**
     * Pinned messages of a group the member can see, latest pin first, with extra `pinned_by_id`,
     * `pinned_by_name` and `pinned_at` attributes.
     */
    public function getPinnedForUser(int $groupId, int $userId, int $limit): Collection;

    /** Replaces the users a message mentions. */
    public function syncMentions(int $messageId, array $userIds): void;

    /** Those of the given users who are shown online now (not offline / invisible). */
    public function onlineUserIds(array $userIds): array;
}
