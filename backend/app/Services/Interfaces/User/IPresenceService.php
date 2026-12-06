<?php

namespace App\Services\Interfaces\User;

/**
 * Online presence and the user's chosen status (MSN-like).
 *
 * - preferred status (user_preferred_status_id): what the user chose (Available, Busy, Invisible…)
 * - effective status (user_status_id): what others see – Offline while no tab is open or when
 *   Invisible, otherwise the preferred one.
 *
 * Every open tab sends a heartbeat (with its own id) and says goodbye when it closes; a user
 * whose tabs are all gone, or silent for too long (app:prune-presence), goes offline.
 */
interface IPresenceService
{
    public function heartbeat(int $userId, string $tabId): void;

    public function leave(int $userId, string $tabId): void;

    /**
     * Sets the chosen status and/or the status message (null: unchanged; '' clears the message).
     */
    public function setStatus(int $userId, ?int $statusId, ?string $statusText): void;

    /**
     * Turns users without a recent heartbeat offline. Returns how many.
     */
    public function pruneStale(): int;
}
