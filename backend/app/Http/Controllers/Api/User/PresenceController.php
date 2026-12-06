<?php

namespace App\Http\Controllers\Api\User;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\User\IPresenceService;
use App\Validators\Interfaces\User\IFriendValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Online presence of the SPA's tabs and the user's chosen status / personal message.
 */
class PresenceController extends Controller
{
    public function __construct(
        protected IPresenceService $presence,
        protected IFriendValidator $validator,
    ) {}

    /** Every open tab, every 30 s */
    public function heartbeat(Request $request): JsonResponse
    {
        $this->presence->heartbeat($request->user()->id, $this->validator->validateApiPresence($request)['tab_id']);

        return response()->json(null, 204);
    }

    /** A tab closes (sent with keepalive) */
    public function leave(Request $request): JsonResponse
    {
        $this->presence->leave($request->user()->id, $this->validator->validateApiPresence($request)['tab_id']);

        return response()->json(null, 204);
    }

    /** `status_id` and/or `status_text` */
    public function update(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiStatus($request);

        $this->presence->setStatus(
            $request->user()->id,
            isset($data['status_id']) ? (int) $data['status_id'] : null,
            array_key_exists('status_text', $data) ? trim((string) $data['status_text']) : null,
        );

        $user = $request->user()->fresh();

        return response()->json([
            'status_id' => (int) $user->user_status_id,
            'preferred_status_id' => (int) $user->user_preferred_status_id,
            'status_text' => (string) ($user->status_text ?? ''),
        ]);
    }
}
