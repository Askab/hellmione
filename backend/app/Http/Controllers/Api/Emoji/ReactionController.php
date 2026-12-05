<?php

namespace App\Http\Controllers\Api\Emoji;

use App\Http\Controllers\Controller;
use App\Http\Resources\MessageResource;
use App\Services\Interfaces\Emoji\IMessageReactionService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Validators\Interfaces\Emoji\IMessageReactionValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReactionController extends Controller
{
    public function __construct(
        protected IMessageReactionService $reactionService,
        protected IMessageService $messageService,
        protected IGroupService $groupService,
        protected IMessageReactionValidator $validator
    ) {}

    /**
     * Adds the current user's reaction, or removes it if it exists. Returns the message.
     */
    public function toggle(Request $request, int $id): MessageResource
    {
        $message = $this->messageService->getById($id);

        abort_if($message === null, 404);
        abort_unless($this->groupService->checkUserIsMember($message->group_id, $request->user()->id), 404);
        abort_unless((int) $message->type === 1, 422, 'System messages can not be reacted to.');

        $data = $this->validator->validateApiReaction($request);

        $this->reactionService->toggleForUser($id, $message->group_id, $request->user()->id, $data['emoji']);

        return new MessageResource($message->fresh()->load(MessageResource::RELATIONS));
    }

    /**
     * The current user's most used reaction emoji, for the quick reaction row.
     */
    public function frequent(Request $request): JsonResponse
    {
        return response()->json([
            'emojis' => $this->reactionService->getFrequentForUser($request->user()->id, 4),
        ]);
    }
}
