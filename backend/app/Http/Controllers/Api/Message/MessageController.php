<?php

namespace App\Http\Controllers\Api\Message;

use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Http\Resources\PinnedMessageResource;
use App\Models\Message;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Validators\Emoji\GifPayload;
use App\Validators\Interfaces\Message\IMessageValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MessageController extends Controller
{
    private const RELATIONS = MessageResource::RELATIONS;

    public function __construct(
        protected IMessageService $messageService,
        protected IGroupService $groupService,
        protected IMessageValidator $validator
    ) {}

    /**
     * A page of messages, oldest first. `?before={id}` loads older messages.
     */
    public function index(Request $request, int $groupId): AnonymousResourceCollection
    {
        $this->ensureMember($request, $groupId);

        $data = $this->validator->validateApiPage($request);
        $userId = $request->user()->id;

        // Oldest first in every mode
        $messages = match (true) {
            isset($data['around']) => $this->messageService->getPageAroundForUser($groupId, $userId, (int) $data['around']),
            isset($data['after']) => $this->messageService->getNewerPageForUser($groupId, $userId, (int) $data['after']),
            default => $this->messageService->getPageForUser($groupId, $userId, $data['before'] ?? null)->reverse()->values(),
        };

        return MessageResource::collection($messages);
    }

    /**
     * The conversation's pinned messages, latest pin first, with `pinned_by` and `pinned_at`.
     */
    public function pins(Request $request, int $groupId): AnonymousResourceCollection
    {
        $this->ensureMember($request, $groupId);

        return PinnedMessageResource::collection($this->messageService->getPinnedForUser($groupId, $request->user()->id));
    }

    /**
     * Search in the conversation: `{ messages, total (first page only), has_more }`;
     * the next page: `cursor` = the last message's id.
     */
    public function search(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);

        $result = $this->messageService->searchInGroup($groupId, $request->user()->id, $this->validator->validateApiSearch($request));

        return response()->json([
            'messages' => MessageResource::collection($result['messages'])->resolve($request),
            'total' => $result['total'],
            'has_more' => $result['has_more'],
        ]);
    }

    public function store(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);

        $data = $this->validator->validateApiMessage($request, $groupId, withFiles: true);

        $message = $this->messageService->sendFormatted(
            $groupId,
            (string) ($data['html'] ?? ''),
            $data['reply_to_id'] ?? null,
            array_map('intval', $data['file_ids'] ?? []),
            ! empty($data['gif']) ? GifPayload::only($data['gif']) : null
        );

        abort_if($message === null, 500);

        return (new MessageResource($message->load(self::RELATIONS)))->response()->setStatusCode(201);
    }

    public function show(Request $request, int $id): MessageResource
    {
        $message = $this->findVisible($request, $id);

        return new MessageResource($message->load(self::RELATIONS));
    }

    public function update(Request $request, int $id): MessageResource
    {
        $message = $this->findOwn($request, $id);

        $data = $this->validator->validateApiMessage($request, $message->group_id, withReply: false);

        abort_unless($this->messageService->editFormatted($id, $data['html']), 500);

        return new MessageResource($this->messageService->getById($id)->load(self::RELATIONS));
    }

    /**
     * Pins or unpins the message for its whole group (`pinned`: true|false).
     */
    public function pin(Request $request, int $id): MessageResource
    {
        $message = $this->findVisible($request, $id);

        abort_unless((int) $message->type === 1, 422, 'System messages can not be pinned.');

        $data = $request->validate(['pinned' => ['required', 'boolean']]);

        abort_unless($this->messageService->setPinned($id, (bool) $data['pinned']), 500);

        return new MessageResource($message->fresh()->load(self::RELATIONS));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->findOwn($request, $id);

        abort_unless($this->messageService->delete($id), 500);

        return response()->json(null, 204);
    }

    /**
     * Removes an attachment from an own message (the file is deleted). A message left with
     * neither text nor files is deleted too.
     */
    public function destroyAttachment(Request $request, int $id, int $fileId): JsonResponse
    {
        $this->findOwn($request, $id);

        abort_unless($this->messageService->removeAttachment($id, $fileId), 404);

        return response()->json(null, 204);
    }

    private function ensureMember(Request $request, int $groupId): void
    {
        abort_unless($this->groupService->checkUserIsMember($groupId, $request->user()->id), 404);
    }

    private function findVisible(Request $request, int $id): Message
    {
        $message = $this->messageService->getById($id);

        abort_if($message === null, 404);
        $this->ensureMember($request, $message->group_id);

        return $message;
    }

    /**
     * The current user's own normal message (system messages can't be edited or deleted).
     */
    private function findOwn(Request $request, int $id): Message
    {
        $message = $this->findVisible($request, $id);

        abort_unless($message->user_id === $request->user()->id && (int) $message->type === 1, 403);

        return $message;
    }
}
