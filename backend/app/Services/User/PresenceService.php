<?php

namespace App\Services\User;

use App\Enums\UserStatusesEnum;
use App\Events\PrivateWebsocket;
use App\Models\User;
use App\Repositories\Interfaces\User\IUserRepository;
use App\Services\Interfaces\User\IPresenceService;
use Illuminate\Support\Facades\Cache;

class PresenceService implements IPresenceService
{
    // Tabs send a heartbeat every 30 s; a tab silent for longer than this is gone
    public const TAB_TTL_SECONDS = 90;

    public function __construct(
        protected IUserRepository $users
    ) {}

    private function tabsKey(int $userId): string
    {
        return "presence:tabs:{$userId}";
    }

    /**
     * What others see for a chosen status (Invisible looks offline; old rows have 0).
     */
    public static function visibleStatus(int $preferred): int
    {
        return match (true) {
            $preferred === UserStatusesEnum::INVISIBLE->value, $preferred === UserStatusesEnum::OFFLINE->value => UserStatusesEnum::OFFLINE->value,
            $preferred < 1 || $preferred > UserStatusesEnum::OFFLINE->value => UserStatusesEnum::AVAILABLE->value,
            default => $preferred,
        };
    }

    /**
     * @param  callable(array): array  $change  receives and returns the live tabs ([tabId => unix time])
     */
    private function withTabs(int $userId, callable $change): array
    {
        return Cache::lock("presence_lock:{$userId}", 5)->block(3, function () use ($userId, $change) {
            $limit = now()->getTimestamp() - self::TAB_TTL_SECONDS;
            $tabs = array_filter((array) Cache::get($this->tabsKey($userId), []), fn ($seen) => $seen >= $limit);
            $tabs = $change($tabs);
            $tabs === [] ? Cache::forget($this->tabsKey($userId)) : Cache::put($this->tabsKey($userId), $tabs, self::TAB_TTL_SECONDS * 2);

            return $tabs;
        });
    }

    public function heartbeat(int $userId, string $tabId): void
    {
        $this->withTabs($userId, fn (array $tabs) => [$tabId => now()->getTimestamp()] + $tabs);
        $this->users->touchLastSeen($userId);

        $user = User::find($userId);
        if ($user && (int) $user->user_status_id === UserStatusesEnum::OFFLINE->value) {
            // Back online (unless invisible)
            $this->publish($user, self::visibleStatus((int) $user->user_preferred_status_id));
        }
    }

    public function leave(int $userId, string $tabId): void
    {
        $tabs = $this->withTabs($userId, function (array $tabs) use ($tabId) {
            unset($tabs[$tabId]);

            return $tabs;
        });

        $user = User::find($userId);
        if ($tabs === [] && $user) {
            $this->publish($user, UserStatusesEnum::OFFLINE->value);
        }
    }

    public function setStatus(int $userId, ?int $statusId, ?string $statusText): void
    {
        $user = User::find($userId);
        if ($user === null) {
            return;
        }

        if ($statusText !== null) {
            $user->forceFill(['status_text' => $statusText === '' ? null : $statusText])->saveQuietly();
        }

        if ($statusId !== null) {
            $this->users->updateStatus($userId, preferred: $statusId);
            $user->user_preferred_status_id = $statusId;
        }

        // Others see the chosen status only while the user has an open tab
        $online = $this->withTabs($userId, fn (array $tabs) => $tabs) !== [];
        $effective = $online ? self::visibleStatus((int) $user->user_preferred_status_id) : UserStatusesEnum::OFFLINE->value;

        $this->publish($user, $effective, force: true);
    }

    public function pruneStale(): int
    {
        $ids = $this->users->staleOnlineUserIds(now()->subSeconds(self::TAB_TTL_SECONDS), UserStatusesEnum::OFFLINE->value);

        foreach (User::whereIn('id', $ids)->get() as $user) {
            $this->publish($user, UserStatusesEnum::OFFLINE->value);
        }

        return count($ids);
    }

    /**
     * Stores the effective status and tells the people who can see this user.
     */
    private function publish(User $user, int $effective, bool $force = false): void
    {
        if (! $force && (int) $user->user_status_id === $effective) {
            return;
        }

        $this->users->updateStatus($user->id, effective: $effective);

        $payload = [
            'user_id' => $user->id,
            'status_id' => $effective,
            'status_text' => (string) ($user->status_text ?? ''),
            // Only the user's own tabs learn the chosen status (e.g. Invisible)
        ];

        foreach ($this->users->audienceIds($user->id) as $memberId) {
            event(new PrivateWebsocket($memberId, 'user.statusUpdated', $memberId === $user->id
                ? $payload + ['preferred_status_id' => (int) $user->user_preferred_status_id]
                : $payload));
        }
    }
}
