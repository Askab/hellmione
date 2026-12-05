<?php

namespace App\Http\Controllers\Api\Voice;

use App\Events\PrivateWebsocket;
use App\Exceptions\CallFullException;
use App\Http\Controllers\Controller;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Voice\ICallService;
use App\Validators\Interfaces\Voice\IVoiceValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Group voice/video calls: membership, heartbeats and WebRTC signaling.
 *
 * Realtime events (to the members' user channels):
 *   call.updated { group_id }                                   – refetch the call state
 *   call.signal  { group_id, from, type, signal_id | candidate } – to one participant
 */
class CallController extends Controller
{
    public function __construct(
        protected ICallService $calls,
        protected IGroupService $groupService,
        protected IVoiceValidator $validator
    ) {}

    public function show(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);

        return response()->json(['call' => $this->present($this->calls->getCall($groupId))]);
    }

    public function join(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);
        $userId = $request->user()->id;
        $media = $this->validator->validateApiMedia($request);

        $previous = $this->calls->currentCallOf($userId);

        try {
            $call = $this->calls->join($groupId, $userId, $media);
        } catch (CallFullException) {
            abort(409, __('This call is full.'));
        }

        if ($previous !== null && $previous !== $groupId) {
            $this->notifyUpdated($previous);
        }
        $this->notifyUpdated($groupId);

        return response()->json([
            'call' => $this->present($call),
            'ice_servers' => $this->calls->iceServers($userId),
        ]);
    }

    public function leave(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);

        $wasIn = $this->calls->isInCall($groupId, $request->user()->id);
        $call = $this->calls->leave($groupId, $request->user()->id);

        if ($wasIn) {
            $this->notifyUpdated($groupId);
        }

        return response()->json(['call' => $this->present($call)]);
    }

    /**
     * Keeps the user in the call (every 15 s) and updates the media flags.
     * 404 = not in the call anymore (e.g. dropped after a network outage): join again.
     */
    public function heartbeat(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);
        $userId = $request->user()->id;
        $media = $this->validator->validateApiMedia($request);

        $before = $this->calls->getCall($groupId)['participants'][$userId] ?? null;
        $call = $this->calls->heartbeat($groupId, $userId, $media);

        abort_if($call === null, 404, 'Not in this call.');

        $after = $call['participants'][$userId];
        $flags = ICallService::MEDIA_FLAGS;
        if (array_intersect_key($before ?? [], array_flip($flags)) != array_intersect_key($after, array_flip($flags))) {
            $this->notifyUpdated($groupId);
        }

        return response()->json(['call' => $this->present($call)]);
    }

    /**
     * Relays a WebRTC signal to one participant. SDPs go through a one-time mailbox
     * (Pusher drops events over ~10 KB); ICE candidates are small and sent inline.
     */
    public function signal(Request $request, int $groupId): JsonResponse
    {
        $this->ensureMember($request, $groupId);
        $from = $request->user()->id;
        $data = $this->validator->validateApiSignal($request);
        $to = (int) $data['to'];

        abort_unless($to !== $from && $this->calls->isInCall($groupId, $from) && $this->calls->isInCall($groupId, $to), 409, 'Both users must be in the call.');

        $payload = ['group_id' => $groupId, 'from' => $from, 'type' => $data['type']];

        if ($data['type'] === 'candidate') {
            $payload['candidate'] = array_intersect_key(
                $data['candidate'],
                array_flip(['candidate', 'sdpMid', 'sdpMLineIndex', 'usernameFragment'])
            );
        } elseif (in_array($data['type'], ['offer', 'answer'], true)) {
            // SDPs are too big for Pusher: the recipient fetches it by id. `streams` tells
            // which incoming stream is the camera and which the screen ({streamId: kind}).
            $payload['signal_id'] = $this->calls->storeSignal($groupId, $from, $to, [
                'type' => $data['type'],
                'sdp' => $data['sdp'],
                'streams' => $data['streams'] ?? [],
            ]);
        }
        // 'watch' / 'unwatch' (a viewer asks for a screen share or stops watching) carry no data

        event(new PrivateWebsocket($to, 'call.signal', $payload));

        return response()->json(null, 202);
    }

    /**
     * Returns an SDP sent to the current user (once; it is deleted afterwards).
     */
    public function takeSignal(Request $request, string $id): JsonResponse
    {
        $stored = $this->calls->takeSignal($id, $request->user()->id);

        abort_if($stored === null, 404);

        return response()->json([
            'group_id' => $stored['group_id'],
            'from' => $stored['from'],
            'type' => $stored['signal']['type'],
            'sdp' => $stored['signal']['sdp'],
            'streams' => (object) ($stored['signal']['streams'] ?? []),
        ]);
    }

    /**
     * Calls going on in the user's groups (for the conversation list).
     */
    public function active(Request $request): JsonResponse
    {
        $active = $this->calls->activeCalls($this->groupService->getGroupIdsByUserId($request->user()->id));

        return response()->json([
            'calls' => collect($active)
                ->map(fn ($call, $groupId) => ['group_id' => $groupId, 'participant_ids' => $call['user_ids'], 'live' => $call['live']])
                ->values(),
        ]);
    }

    private function ensureMember(Request $request, int $groupId): void
    {
        abort_unless($this->groupService->checkUserIsMember($groupId, $request->user()->id), 404);
    }

    private function notifyUpdated(int $groupId): void
    {
        foreach ($this->groupService->getGroupMemberIds($groupId) as $memberId) {
            event(new PrivateWebsocket($memberId, 'call.updated', ['group_id' => $groupId]));
        }
    }

    private function present(?array $call): ?array
    {
        if ($call === null) {
            return null;
        }

        $participants = collect($call['participants'])
            ->sortBy('joined_at')
            ->map(fn ($participant) => [
                'user_id' => $participant['user_id'],
                'joined_at' => $participant['joined_at'],
                'muted' => $participant['muted'],
                'deafened' => $participant['deafened'],
                'camera' => $participant['camera'],
                'screen' => $participant['screen'],
            ])
            ->values();

        return [
            'group_id' => $call['group_id'],
            'started_at' => $call['started_at'],
            'participants' => $participants,
        ];
    }
}
