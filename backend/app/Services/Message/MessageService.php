<?php

namespace App\Services\Message;

use App\Enums\GroupTypeEnum;
use App\Enums\MessageTypeEnum;
use App\Enums\UserStatusesEnum;
use App\Events\PrivateWebsocket;
use App\Jobs\LinkCrawlerJob;
use App\Models\Message;
use App\Models\MessagePinnedItem;
use App\Notifications\NewMessageNotification;
use App\Repositories\Interfaces\Message\IMessageRepository;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use Exception;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

class MessageService implements IMessageService
{
    public function __construct(
        protected IMessageRepository $repository,
        protected IGroupService $groupService,
        protected IUserService $userService,
        protected IFileService $fileService,
        protected IHtmlSanitizerService $sanitizer
    ) {}

    public function getAll(): Collection
    {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id): ?Message
    {

        return $this->repository->getById($id);
    }

    public function getMessagesByScrolling(int $groupId, int $timestamp): Collection
    {

        return $this->repository->getMessagesByScrolling($groupId, $timestamp);
    }

    public function getMessageReactions(int $messageId): array
    {

        return $this->repository->getMessageReactions($messageId);
    }

    public function search(int $groupId, string $searchQuery): Collection
    {

        $userId = $this->userService->getCurrentUser()->id;

        return $this->repository->search($groupId, $userId, $searchQuery);
    }

    public function togglePin(array $data): MessagePinnedItem
    {

        $data['user_id'] = $this->userService->getCurrentUser()->id;

        return $this->repository->togglePin($data);
    }

    public function create(array $data, int $type = 1): ?Message
    {

        $data['type'] = $type;

        $model = $this->repository->create($data);

        if ($model !== null) {
            return $model;
        }

        return null;
    }

    public function handleSeenAt(int $groupId): bool
    {

        $currentUser = $this->userService->getCurrentUser();

        // Check if there are any unseen messages
        if ($this->repository->hasAnyUnseenMessages($groupId, $currentUser->id) === false) {

            return true; // true, because there are no errors
        }

        // Refresh last read at
        $this->groupService->refreshLastReadAt(
            $groupId,
            $currentUser->id
        );

        // Get current group members to send "I seen at" event
        $groupMemberIds = $this->groupService->getGroupMemberIds($groupId);

        $groupMemberIds = $groupMemberIds->filter(
            function ($memberId) use ($currentUser) {
                return $memberId !== $currentUser->id;
            }
        );

        try {

            foreach ($groupMemberIds as $id) {

                event(new PrivateWebsocket($id, 'message.seenAt', ['group_id' => $groupId, 'user_id' => $currentUser->id, 'seen_at' => now()->toIso8601String()]));
            }

            return true;

        } catch (Exception $e) {
            return false;
        }
    }

    public function sendMessage(array $data, int $type = 1, bool $includeCurrentUser = false): ?Message
    {

        $currentUser = $this->userService->getCurrentUser();

        $message = $this->create($data, $type);

        if ($message !== null) {

            // Handle URL previews
            if ($message->type === 1) {

                $this->handleLinkPreview($message);
            }

            // Set Group profile picture to me if it's a private message
            if ($message->group->type === GroupTypeEnum::CONVERSATION->value) {

                $message->group->setRelation('profilePicture', $message->author->profilePicture);
            }

            foreach ($message->group->members as $member) {

                if ($includeCurrentUser === false && $member->id === $currentUser->id) {

                    continue;
                }

                event(new PrivateWebsocket($member->id, 'message.new', ['id' => $message->id, 'group_id' => $message->group_id, 'user_id' => $message->user_id]));
            }

            $this->notifyByPush($message);

            return $message;
        }

        return null;
    }

    /**
     * Web push to the members about a new message: never to the author or about system messages,
     * nobody who is Busy (do not disturb), and from muted conversations only when mentioned.
     */
    protected function notifyByPush(Message $message): void
    {
        if ((int) $message->type !== MessageTypeEnum::NORMAL->value) {
            return;
        }

        $mentioned = $message->mentions()->pluck('mentioned_user_id')->map(fn ($id) => (int) $id)->all();

        foreach ($message->group->members as $member) {
            $isMentioned = in_array((int) $member->id, $mentioned, true);
            $muted = $member->pivot->muted_until !== null && $member->pivot->muted_until >= now();

            if ((int) $member->id === (int) $message->user_id
                || (int) $member->user_status_id === UserStatusesEnum::BUSY->value
                || ($muted && ! $isMentioned)) {
                continue;
            }

            $text = MessagePushText::for($message, $isMentioned);
            $member->notify(new NewMessageNotification($text['title'], $text['body'], (int) $message->group_id, $isMentioned));
        }
    }

    public function update(int $id, array $data): bool
    {

        $message = $this->repository->getById($id);

        if ($message->user_id !== $this->userService->getCurrentUser()->id) {
            return false;
        }

        if ($message->type > 1) {
            return false;
        }

        if ($this->repository->update($id, $data)) {

            $message = $this->repository->getById($id);

            // Get Group member ids
            $groupMemberIds = $this->groupService->getGroupMemberIds($data['group_id']);

            foreach ($groupMemberIds as $memberId) {

                event(new PrivateWebsocket($memberId, 'message.edited', ['id' => $message->id, 'group_id' => $message->group_id]));
            }

            return true;
        }

        return false;
    }

    public function delete(int $id): bool
    {

        $message = $this->repository->getById($id);

        if ($message->user_id !== $this->userService->getCurrentUser()->id) {
            return false;
        }

        if ($message->type > 1) {
            return false;
        }

        if ($this->repository->delete($id)) {

            // Get Group member ids
            $groupMemberIds = $this->groupService->getGroupMemberIds($message->group_id);

            foreach ($groupMemberIds as $memberId) {

                event(new PrivateWebsocket($memberId, 'message.deleted', ['id' => $message->id, 'group_id' => $message->group_id]));
            }

            return true;
        }

        return false;
    }

    public function deleteAttachment(array $data): bool
    {

        $currentUser = $this->userService->getCurrentUser();

        $message = $this->getById($data['id']);

        if ($message->author->id != $currentUser->id) {

            return false;
        }

        if ($this->repository->deleteAttachment($data)) {

            if ($this->fileService->delete($data['file_id']) === false) {

                return false;
            }

            $groupMemberIds = $this->groupService->getGroupMemberIds($message->group_id);

            foreach ($groupMemberIds as $memberId) {

                event(new PrivateWebsocket($memberId, 'message.attachmentDeleted', ['id' => (int) $data['id'], 'file_id' => (int) $data['file_id'], 'group_id' => $message->group_id]));
            }

            return true;
        } else {

            return false;
        }
    }

    protected function handleLinkPreview(Message $message): void
    {

        preg_match_all('#rel="[^"]+?"\s*href=["]{1}([^"]+?)"#i', $message->message, $matches);

        foreach ($matches[1] as $url) {

            LinkCrawlerJob::dispatch(trim($url), $message);
        }
    }

    public function handleTyping(int $groupId): bool
    {

        $groupMemberIds = $this->groupService->getGroupMemberIds($groupId);
        $currentUser = $this->userService->getCurrentUser();

        foreach ($groupMemberIds as $id) {

            event(new PrivateWebsocket($id, 'message.typing', ['group_id' => $groupId, 'user_id' => $currentUser->id, 'user_name' => $currentUser->name]));
        }

        return true;
    }

    // ── /api methods ─────────────────────────────────────────────────────────

    public const PAGE_SIZE = 30;

    public const SEARCH_PAGE_SIZE = 25;

    // Discord allows 50 pins per channel; we show a little more
    public const PINS_LIMIT = 100;

    public function getPageForUser(int $groupId, int $userId, ?int $beforeId = null): Collection
    {

        return $this->repository->getPageForUser($groupId, $userId, $beforeId, self::PAGE_SIZE);
    }

    public function sendFormatted(int $groupId, string $html, ?int $replyToId = null, array $fileIds = [], ?array $gif = null): ?Message
    {

        $message = $this->sendMessage([
            'group_id' => $groupId,
            'user_id' => $this->userService->getCurrentUser()->id,
            'message' => $stored = (trim($html) === '' ? '' : $this->formattedToStored($html)),
            'reply_to_id' => $replyToId,
            'files' => $fileIds,
            'gif' => $gif,
            'mentions' => $this->mentionedUserIds($groupId, $stored),
        ], includeCurrentUser: true);

        return $message?->id ? $this->repository->getById($message->id) : null;
    }

    public function getGroupFiles(int $groupId, int $userId, array $filters, ?string $cursor = null): array
    {
        $pageSize = max(1, (int) config('file.files_window_page_size'));

        // One more than a page tells whether there is a next page
        $files = $this->repository->getGroupFilesForUser($groupId, $userId, $filters, GroupFileCursor::decode($cursor), $pageSize + 1);

        return [
            'files' => $files->take($pageSize)->values(),
            'has_more' => $files->count() > $pageSize,
        ];
    }

    public function getGroupFileFacets(int $groupId, int $userId): array
    {
        return $this->repository->getGroupFileFacets($groupId, $userId);
    }

    public function removeAttachment(int $messageId, int $fileId): bool
    {

        $message = $this->repository->getById($messageId);

        if ($message === null || ! $this->repository->deleteAttachment(['id' => $messageId, 'file_id' => $fileId])) {
            return false;
        }

        $this->fileService->delete($fileId);
        $this->repository->refreshSearchText($messageId);

        $message->load('files');
        $text = trim(html_entity_decode(strip_tags((string) $message->message), ENT_QUOTES | ENT_HTML5, 'UTF-8'));

        if ($message->files->isEmpty() && empty($message->gif) && $text === '' && ! str_contains((string) $message->message, 'custom-emoticon')) {
            return $this->delete($messageId);
        }

        foreach ($this->groupService->getGroupMemberIds($message->group_id) as $memberId) {
            event(new PrivateWebsocket($memberId, 'message.edited', ['id' => $message->id, 'group_id' => $message->group_id]));
        }

        return true;
    }

    public function editFormatted(int $id, string $html): bool
    {

        $message = $this->repository->getById($id);

        if ($message === null) {
            return false;
        }

        $stored = $this->formattedToStored($html);
        $mentions = $this->mentionedUserIds($message->group_id, $stored, (int) $message->user_id);

        if (! $this->update($id, ['message' => $stored, 'group_id' => $message->group_id])) {
            return false;
        }

        $this->repository->syncMentions($id, $mentions);

        return true;
    }

    /**
     * Who a message notifies: named members, everyone for @everyone, the online members for @here
     * (never the author). Naming someone who is not a member is refused.
     */
    protected function mentionedUserIds(int $groupId, string $stored, ?int $authorId = null): array
    {
        $found = MentionExtractor::extract($stored);

        if ($found['user_ids'] === [] && ! $found['everyone'] && ! $found['here']) {
            return [];
        }

        $authorId ??= $this->userService->getCurrentUser()->id;
        $members = array_map('intval', $this->groupService->getGroupMemberIds($groupId)->all());

        if (array_diff($found['user_ids'], $members) !== []) {
            throw ValidationException::withMessages(['html' => 'You can only mention members of this conversation.']);
        }

        $ids = $found['user_ids'];
        if ($found['everyone']) {
            $ids = array_merge($ids, $members);
        } elseif ($found['here']) {
            $ids = array_merge($ids, $this->repository->onlineUserIds($members));
        }

        return array_values(array_diff(array_unique($ids), [$authorId]));
    }

    /**
     * Editor HTML → stored format: sanitized, URLs linked, wrapped in <p> like older messages.
     */
    protected function formattedToStored(string $html): string
    {

        return '<p>'.$this->sanitizer->sanitizeMessage($html).'</p>';
    }

    public function setPinned(int $id, bool $pinned): bool
    {

        $message = $this->repository->getById($id);

        if ($message === null) {
            return false;
        }

        $this->repository->setPinned($id, $message->group_id, $this->userService->getCurrentUser()->id, $pinned);

        foreach ($this->groupService->getGroupMemberIds($message->group_id) as $memberId) {
            event(new PrivateWebsocket($memberId, 'message.pinned', ['id' => $id, 'group_id' => $message->group_id, 'pinned' => $pinned]));
        }

        return true;
    }

    public function getNewerPageForUser(int $groupId, int $userId, int $afterId): Collection
    {
        return $this->repository->getNewerPageForUser($groupId, $userId, $afterId, self::PAGE_SIZE);
    }

    public function getPageAroundForUser(int $groupId, int $userId, int $messageId): Collection
    {
        $half = intdiv(self::PAGE_SIZE, 2);

        // The message and the ones before it (newest first), then the ones after it
        $older = $this->repository->getPageForUser($groupId, $userId, $messageId + 1, $half + 1);
        $newer = $this->repository->getNewerPageForUser($groupId, $userId, $messageId, $half);

        return $older->reverse()->concat($newer)->values();
    }

    public function searchInGroup(int $groupId, int $userId, array $filters): array
    {
        $messages = $this->repository->searchInGroup($groupId, $userId, $filters, self::SEARCH_PAGE_SIZE + 1);

        return [
            'messages' => $messages->take(self::SEARCH_PAGE_SIZE)->values(),
            // Counted once, for the first page ("N Results")
            'total' => empty($filters['cursor']) ? $this->repository->countSearchInGroup($groupId, $userId, $filters) : null,
            'has_more' => $messages->count() > self::SEARCH_PAGE_SIZE,
        ];
    }

    public function getPinnedForUser(int $groupId, int $userId): Collection
    {
        return $this->repository->getPinnedForUser($groupId, $userId, self::PINS_LIMIT);
    }
}
