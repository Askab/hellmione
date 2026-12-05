<?php

namespace App\Services\Voice;

use App\Exceptions\CallFullException;
use App\Services\Interfaces\Voice\ICallService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class CallService implements ICallService
{
    private function callKey(int $groupId): string
    {
        return "call:{$groupId}";
    }

    private function userKey(int $userId): string
    {
        return "call_user:{$userId}";
    }

    private function signalKey(string $id): string
    {
        return "call_signal:{$id}";
    }

    private function nowMs(): int
    {
        return now()->getTimestampMs();
    }

    private function ttl(): int
    {
        return (int) config('webrtc.heartbeat_ttl');
    }

    /**
     * Runs $callback while holding the call's lock (joins/leaves don't overwrite each other).
     */
    private function locked(int $groupId, callable $callback): mixed
    {
        return Cache::lock("call_lock:{$groupId}", 5)->block(3, $callback);
    }

    private function media(array $media): array
    {
        return array_map(
            fn ($flag) => (bool) ($media[$flag] ?? false),
            array_combine(self::MEDIA_FLAGS, self::MEDIA_FLAGS)
        );
    }

    /**
     * Drops participants whose last heartbeat is older than the TTL.
     */
    private function pruned(?array $call): ?array
    {
        if ($call === null) {
            return null;
        }

        $limit = $this->nowMs() - $this->ttl() * 1000;
        $call['participants'] = array_filter($call['participants'], fn ($participant) => $participant['last_seen'] >= $limit);

        return $call['participants'] ? $call : null;
    }

    private function save(int $groupId, ?array $call): ?array
    {
        if ($call === null || empty($call['participants'])) {
            Cache::forget($this->callKey($groupId));

            return null;
        }

        // Abandoned calls expire by themselves
        Cache::put($this->callKey($groupId), $call, $this->ttl() * 4);

        return $call;
    }

    public function getCall(int $groupId): ?array
    {
        return $this->pruned(Cache::get($this->callKey($groupId)));
    }

    public function join(int $groupId, int $userId, array $media = []): array
    {
        $previous = $this->currentCallOf($userId);

        if ($previous !== null && $previous !== $groupId) {
            $this->leave($previous, $userId);
        }

        $call = $this->locked($groupId, function () use ($groupId, $userId, $media) {
            $now = $this->nowMs();
            $call = $this->getCall($groupId) ?? ['group_id' => $groupId, 'started_at' => $now, 'participants' => []];

            if (! isset($call['participants'][$userId]) && count($call['participants']) >= config('webrtc.max_participants')) {
                throw new CallFullException;
            }

            $call['participants'][$userId] = [
                'user_id' => $userId,
                'joined_at' => $call['participants'][$userId]['joined_at'] ?? $now,
                'last_seen' => $now,
            ] + $this->media($media);

            return $this->save($groupId, $call);
        });

        Cache::put($this->userKey($userId), $groupId, $this->ttl() * 4);

        return $call;
    }

    public function leave(int $groupId, int $userId): ?array
    {
        if (Cache::get($this->userKey($userId)) === $groupId) {
            Cache::forget($this->userKey($userId));
        }

        return $this->locked($groupId, function () use ($groupId, $userId) {
            $call = $this->getCall($groupId);

            if ($call === null) {
                return null;
            }

            unset($call['participants'][$userId]);

            return $this->save($groupId, $call);
        });
    }

    public function heartbeat(int $groupId, int $userId, array $media = []): ?array
    {
        return $this->locked($groupId, function () use ($groupId, $userId, $media) {
            $call = $this->getCall($groupId);

            if (! isset($call['participants'][$userId])) {
                return null;
            }

            $call['participants'][$userId] = array_merge(
                $call['participants'][$userId],
                $this->media($media),
                ['last_seen' => $this->nowMs()]
            );
            Cache::put($this->userKey($userId), $groupId, $this->ttl() * 4);

            return $this->save($groupId, $call);
        });
    }

    public function isInCall(int $groupId, int $userId): bool
    {
        return isset($this->getCall($groupId)['participants'][$userId]);
    }

    public function currentCallOf(int $userId): ?int
    {
        $groupId = Cache::get($this->userKey($userId));

        return $groupId !== null && $this->isInCall((int) $groupId, $userId) ? (int) $groupId : null;
    }

    public function activeCalls(array $groupIds): array
    {
        $active = [];

        foreach ($groupIds as $groupId) {
            $call = $this->getCall((int) $groupId);

            if ($call !== null) {
                $active[(int) $groupId] = [
                    'user_ids' => array_keys($call['participants']),
                    'live' => collect($call['participants'])->contains(fn ($participant) => ! empty($participant['screen'])),
                ];
            }
        }

        return $active;
    }

    public function storeSignal(int $groupId, int $fromUserId, int $toUserId, array $signal): string
    {
        $id = (string) Str::uuid();

        Cache::put($this->signalKey($id), [
            'group_id' => $groupId,
            'from' => $fromUserId,
            'to' => $toUserId,
            'signal' => $signal,
        ], (int) config('webrtc.signal_ttl'));

        return $id;
    }

    public function takeSignal(string $id, int $userId): ?array
    {
        $stored = Cache::get($this->signalKey($id));

        if ($stored === null || $stored['to'] !== $userId) {
            return null;
        }

        Cache::forget($this->signalKey($id));

        return $stored;
    }

    public function iceServers(int $userId): array
    {
        $servers = [];
        $stun = config('webrtc.stun_urls');

        if ($stun) {
            $servers[] = ['urls' => array_values($stun)];
        }

        $turn = config('webrtc.turn');

        if (! empty($turn['urls'])) {
            if (! empty($turn['secret'])) {
                // coturn use-auth-secret: username = expiry:user, credential = base64(hmac-sha1)
                $username = (now()->timestamp + $turn['ttl']).':'.$userId;
                $credential = base64_encode(hash_hmac('sha1', $username, $turn['secret'], true));
            } else {
                $username = $turn['username'];
                $credential = $turn['credential'];
            }

            $servers[] = array_filter([
                'urls' => array_values($turn['urls']),
                'username' => $username,
                'credential' => $credential,
            ], fn ($value) => $value !== null);
        }

        return $servers;
    }
}
