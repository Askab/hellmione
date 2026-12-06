<?php

namespace App\Services\Interfaces\Message;

use App\Models\Message;
use App\Models\MessagePinnedItem;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface IMessageService
{
    public function getAll(): Collection;

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator;

    public function getById(int $id): ?Message;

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
     * Returns a collection of Message records that belong to a given group and have a larger id than a given last message id.
     *
     * This function is used for infinite scrolling in the chat.
     *
     * @param  int  $groupId  The ID of the group to get messages from.
     * @param  int  $timestamp  The timestamp of the last message to get messages newer than.
     * @return Collection A collection of Message records.
     */
    public function getMessagesByScrolling(int $groupId, int $timestamp): Collection;

    /**
     * Search for messages in a given group that belong to a given user and match a given query.
     *
     * @param  int  $groupId  The ID of the group to search in.
     * @param  string  $searchQuery  The query to search for.
     * @return Collection A collection of Message records that match the query.
     */
    public function search(int $groupId, string $searchQuery): Collection;

    /**
     * Pins the message
     *
     * @return void
     */
    public function togglePin(array $data): MessagePinnedItem;

    public function handleSeenAt(int $groupId): bool;

    public function create(array $data, int $type = 1): ?Message;

    public function sendMessage(array $data, int $type = 1, bool $includeCurrentUser = false): ?Message;

    public function update(int $id, array $data): bool;

    public function delete(int $id): bool;

    /**
     * Deletes a Message attachment by message id and file_id
     */
    public function deleteAttachment(array $data): bool;

    public function handleTyping(int $groupId): bool;

    // /api methods

    /** Newest-first page (30) of messages visible to the user, older than $beforeId. */
    public function getPageForUser(int $groupId, int $userId, ?int $beforeId = null): Collection;

    /**
     * Sends editor HTML (sanitized with sanitizeMessage(), URLs linked) as the current user;
     * broadcasts message.new.
     */
    /**
     * Sends editor HTML, with attachments (own unsent uploads) and/or a GIF (GifPayload).
     */
    public function sendFormatted(int $groupId, string $html, ?int $replyToId = null, array $fileIds = [], ?array $gif = null): ?Message;

    /**
     * Removes an attachment from a message and deletes the file; deletes the message when
     * nothing is left in it. Members get 'message.edited' / 'message.deleted'.
     */
    public function removeAttachment(int $messageId, int $fileId): bool;

    /**
     * One page of the files of a group for the current member (see IMessageRepository), after
     * `$cursor` (GroupFileCursor of the previous page's last row; null: first page).
     * Returns ['files' => Collection, 'has_more' => bool]; page size: file.files_window_page_size.
     */
    public function getGroupFiles(int $groupId, int $userId, array $filters, ?string $cursor = null): array;

    /**
     * ['extensions' => [...], 'uploaders' => [[id, name], ...]] of a group's files.
     */
    public function getGroupFileFacets(int $groupId, int $userId): array;

    /** Replaces the content of the current user's own message; broadcasts message.edited. */
    public function editFormatted(int $id, string $html): bool;

    /** Pins/unpins the message for its group and broadcasts message.pinned. */
    public function setPinned(int $id, bool $pinned): bool;

    /**
     * Messages newer than `$afterId` (oldest first, one page) – scrolling down after a jump.
     */
    public function getNewerPageForUser(int $groupId, int $userId, int $afterId): Collection;

    /**
     * The page around a message (a jump from search): up to half a page before it, the message
     * itself and up to half a page after it, oldest first.
     */
    public function getPageAroundForUser(int $groupId, int $userId, int $messageId): Collection;

    /**
     * Search in a group (see IMessageRepository::searchInGroup()):
     * ['messages' => Collection, 'total' => int, 'has_more' => bool].
     */
    public function searchInGroup(int $groupId, int $userId, array $filters): array;

    /**
     * The group's pinned messages for a member, latest pin first (see IMessageRepository).
     */
    public function getPinnedForUser(int $groupId, int $userId): Collection;
}
