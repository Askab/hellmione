<?php

namespace App\Http\Controllers\Api\Message;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\Message\IGroupManagementService;
use App\Validators\Interfaces\Message\IGroupValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Creating and running groups (owner / member roles) and each member's own settings of a
 * conversation (mute, pin to the top, clear my history). See IGroupManagementService.
 */
class GroupManagementController extends Controller
{
    public function __construct(
        protected IGroupManagementService $groups,
        protected IGroupValidator $validator,
    ) {}

    /** `{ id }` of the new group */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiCreate($request);
        $group = $this->groups->create($request->user()->id, $data, $data['user_ids'] ?? []);

        return response()->json(['id' => $group->id], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->groups->update($request->user()->id, $id, $this->validator->validateApiUpdate($request));

        return response()->json(null, 204);
    }

    public function updatePicture(Request $request, int $id): JsonResponse
    {
        $this->groups->setPicture($request->user()->id, $id, $this->validator->validateApiPicture($request)['image']);

        return response()->json(null, 204);
    }

    public function destroyPicture(Request $request, int $id): JsonResponse
    {
        $this->groups->removePicture($request->user()->id, $id);

        return response()->json(null, 204);
    }

    /** `{ added: [userId…] }` */
    public function addMembers(Request $request, int $id): JsonResponse
    {
        $data = $this->validator->validateApiMembers($request);

        return response()->json(['added' => $this->groups->addMembers($request->user()->id, $id, $data['user_ids'])]);
    }

    public function removeMember(Request $request, int $id, int $userId): JsonResponse
    {
        $this->groups->removeMember($request->user()->id, $id, $userId);

        return response()->json(null, 204);
    }

    public function leave(Request $request, int $id): JsonResponse
    {
        $this->groups->leave($request->user()->id, $id);

        return response()->json(null, 204);
    }

    public function mute(Request $request, int $id): JsonResponse
    {
        $data = $this->validator->validateApiMute($request);
        $this->groups->mute($request->user()->id, $id, $data['minutes'] === null ? null : (int) $data['minutes']);

        return response()->json(null, 204);
    }

    public function pin(Request $request, int $id): JsonResponse
    {
        $this->groups->pin($request->user()->id, $id, (bool) $this->validator->validateApiPin($request)['pinned']);

        return response()->json(null, 204);
    }

    public function clear(Request $request, int $id): JsonResponse
    {
        $this->groups->clearHistory($request->user()->id, $id);

        return response()->json(null, 204);
    }
}
