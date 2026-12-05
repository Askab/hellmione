<?php

namespace App\Http\Controllers\Api\Message;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupResource;
use App\Http\Resources\GroupSummaryResource;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GroupController extends Controller
{
    private const MEMBER_RELATIONS = ['members.profilePicture.border', 'members.nameplate', 'profilePicture'];

    public function __construct(
        protected IGroupService $groupService,
        protected IMessageService $messageService
    ) {}

    /**
     * The user's groups and conversations for the sidebar (pinned first, then by last message).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        return GroupSummaryResource::collection($this->groupService->getSidebarGroups($request->user()->id));
    }

    public function show(Request $request, int $id): GroupResource
    {
        $group = $this->groupService->getById($id, ['additional' => ['userId' => $request->user()->id]]);

        abort_if($group === null, 404);

        return new GroupResource($group->load(self::MEMBER_RELATIONS));
    }

    /**
     * Marks the group as read for the current user (broadcasts message.seenAt).
     */
    public function markRead(Request $request, int $id): JsonResponse
    {
        $this->ensureMember($request, $id);

        $this->messageService->handleSeenAt($id);

        return response()->json(null, 204);
    }

    /**
     * Broadcasts a "typing" event to the group's members.
     */
    public function typing(Request $request, int $id): JsonResponse
    {
        $this->ensureMember($request, $id);

        $this->messageService->handleTyping($id);

        return response()->json(null, 204);
    }

    private function ensureMember(Request $request, int $groupId): void
    {
        abort_unless($this->groupService->checkUserIsMember($groupId, $request->user()->id), 404);
    }
}
