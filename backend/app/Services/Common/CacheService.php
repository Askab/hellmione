<?php

namespace App\Services\Common;

use App\Services\Interfaces\Common\ICacheService;
use App\Services\Interfaces\User\IUserService;
use App\Services\Interfaces\Common\IConfigService;

use Illuminate\Support\Facades\Cache;

class CacheService implements ICacheService
{
    public function __construct(
        protected IUserService $userService,
        protected IConfigService $configService
    ){}
    
    public function get(\UnitEnum|array|string $key, mixed $default = null) : mixed {

        return Cache::get($key, $default);
    }

    public function put(
        \UnitEnum|array|string $key, 
        mixed $value, 
        \DateTimeInterface|\DateInterval|int|null $ttl) : bool {

        return Cache::put($key, $value, $ttl);
    }

    public function joinCall($groupId) : array {

        $cacheKey = "room_users_{$groupId}";
        $timeKey = "room_start_time_{$groupId}";

        $currentUser = $this->userService->getCurrentUser();

        $users = Cache::get($cacheKey, []);

        $startTime = Cache::get($timeKey, 0);

        // If the current user is the fist, we define the start time.
        if (!is_array($users) || empty($users)) {

            $startTime = Cache::rememberForever($timeKey, function () {
                /**
                 * In production, the VPS's time is in a hurry by about 4 minutes.
                 */
                if(env('APP_ENV') === 'production') {

                    $timeGap = $this->configService->getConfigValue('webrtc.time.gap');

                    return now()->subMinutes($timeGap['minutes'])->subSeconds($timeGap['seconds'])->timestamp * 1000;
                } else {
                    return now()->timestamp * 1000;
                }
            });
        } else {
            $startTime = Cache::get($timeKey, 0);
        }

        // If the current user is not in the list, we add it.
        if (!in_array($currentUser->id, $users)) {
            $users[] = $currentUser->id;
            Cache::put($cacheKey, $users);
        }

        return [
            'userCount' => count($users),
            'startTime' => $startTime
        ];
    }

    public function leaveCall(int $groupId, int $userId) : array {

        $cacheKey = "room_users_{$groupId}";

        $users = Cache::get($cacheKey, []);

        $users = array_diff($users, [$userId]);

        if (empty($users) === true) {

            Cache::forget($cacheKey);
            Cache::forget("room_start_time_{$groupId}");
        } else {
            Cache::put($cacheKey, $users);
        }

        return [
            'userCount' => count($users)
        ];
    }

    public function getUsersInCall($groupId) : array {

        $cacheKey = "room_users_{$groupId}";

        return Cache::get($cacheKey, []);
    }

    public function checkIfUserIsInCall(array $groupIds) : int {

        $userId = $this->userService->getCurrentUser()->id;

        foreach($groupIds as $groupId) {

            if(
                Cache::has("room_users_{$groupId}") && 
                in_array($userId, Cache::get("room_users_{$groupId}"))
                ) {

                return $groupId;
            }
        }

        return 0;
    }

    public function clear() {
        \Cache::flush();
    }
}