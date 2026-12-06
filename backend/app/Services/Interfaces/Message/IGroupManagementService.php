<?php

namespace App\Services\Interfaces\Message;

use App\Models\Group;
use Illuminate\Http\UploadedFile;

/**
 * Creating and running groups, and each member's own settings of a conversation.
 *
 * Roles: the owner (groups.creator_id) edits the name/title/picture and removes members; any
 * member invites their friends and can leave (the owner's leaving passes the group to the
 * earliest joined member). Private conversations only have the own settings (mute, pin, clear).
 *
 * Members get 'group.updated' { group_id } after a change; a removed / leaving user gets
 * 'group.removed' { group_id }. Rule violations: 403 (not the owner), 404 (not a member),
 * 422 (ValidationException with a message).
 */
interface IGroupManagementService
{
    public const MAX_MEMBERS = 50;

    /** Mute durations in minutes; null = until turned back on */
    public const MUTE_MINUTES = [15, 60, 480, 1440];

    public function create(int $ownerId, array $data, array $memberIds): Group;

    public function update(int $userId, int $groupId, array $data): void;

    public function setPicture(int $userId, int $groupId, UploadedFile $image): void;

    public function removePicture(int $userId, int $groupId): void;

    /** Invites friends of the user; returns the ids added. */
    public function addMembers(int $userId, int $groupId, array $memberIds): array;

    public function removeMember(int $userId, int $groupId, int $memberId): void;

    public function leave(int $userId, int $groupId): void;

    /** `$minutes`: one of MUTE_MINUTES, null = until turned on, 0 = unmute */
    public function mute(int $userId, int $groupId, ?int $minutes): void;

    public function pin(int $userId, int $groupId, bool $pinned): void;

    /** Hides the conversation's history so far for this user only */
    public function clearHistory(int $userId, int $groupId): void;
}
