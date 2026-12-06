<?php

namespace App\Http\Controllers\Api\User;

use App\Http\Controllers\Controller;
use App\Http\Resources\FriendResource;
use App\Services\Interfaces\User\IFriendService;
use App\Validators\Interfaces\User\IFriendValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * The Friends window: friends, incoming and sent requests, opening a private conversation.
 */
class FriendController extends Controller
{
    public function __construct(
        protected IFriendService $friends,
        protected IFriendValidator $validator,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $overview = $this->friends->overview($request->user()->id);

        return response()->json([
            'friends' => FriendResource::collection($overview['friends'])->resolve($request),
            'incoming' => FriendResource::collection($overview['incoming'])->resolve($request),
            'outgoing' => FriendResource::collection($overview['outgoing'])->resolve($request),
        ]);
    }

    /**
     * A request by exact email. `{ result: 'requested' | 'accepted' }` (accepted: they had asked me).
     */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiRequest($request);

        return response()->json(['result' => $this->friends->request($request->user()->id, $data['email'])], 201);
    }

    public function accept(Request $request, int $userId): JsonResponse
    {
        $this->friends->accept($request->user()->id, $userId);

        return response()->json(null, 204);
    }

    public function decline(Request $request, int $userId): JsonResponse
    {
        $this->friends->decline($request->user()->id, $userId);

        return response()->json(null, 204);
    }

    public function cancel(Request $request, int $userId): JsonResponse
    {
        $this->friends->cancel($request->user()->id, $userId);

        return response()->json(null, 204);
    }

    public function destroy(Request $request, int $userId): JsonResponse
    {
        $this->friends->remove($request->user()->id, $userId);

        return response()->json(null, 204);
    }

    /**
     * Opens (or creates) the private conversation with a friend: `{ group_id }`.
     */
    public function conversation(Request $request, int $userId): JsonResponse
    {
        return response()->json(['group_id' => $this->friends->conversationWith($request->user()->id, $userId)->id]);
    }
}
