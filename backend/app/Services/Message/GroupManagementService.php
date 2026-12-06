<?php

namespace App\Services\Message;

use App\Enums\GroupTypeEnum;
use App\Enums\MessageTypeEnum;
use App\Events\PrivateWebsocket;
use App\Models\Group;
use App\Repositories\Interfaces\Message\IGroupRepository;
use App\Repositories\Interfaces\User\IFriendRepository;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\Message\IGroupManagementService;
use App\Services\Interfaces\Message\IMessageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;

class GroupManagementService implements IGroupManagementService
{
    // "Until I turn it back on"
    private const FOREVER = '2999-12-31 23:59:59';

    public function __construct(
        protected IGroupRepository $groups,
        protected IFriendRepository $friends,
        protected IMessageService $messages,
        protected IFileService $files,
        protected IProfilePictureService $pictures,
    ) {}

    public function create(int $ownerId, array $data, array $memberIds): Group
    {
        $memberIds = $this->checkInvitable($ownerId, array_diff(array_map('intval', $memberIds), [$ownerId]), 1);

        $group = $this->groups->createGroup($ownerId, $data, $memberIds);
        $this->notify($group->id);

        return $group;
    }

    public function update(int $userId, int $groupId, array $data): void
    {
        $this->ownedGroup($userId, $groupId);
        $this->groups->updateDetails($groupId, $data);
        $this->notify($groupId);
    }

    public function setPicture(int $userId, int $groupId, UploadedFile $image): void
    {
        $this->ownedGroup($userId, $groupId);

        $file = $this->files->upload($image);
        abort_if($file === null, 500, 'The picture could not be stored.');

        $this->pictures->refresh([
            'file_id' => $file->id,
            'profile_pictureable_id' => $groupId,
            'profile_pictureable_type' => Group::class,
            'profile_picture_border_id' => 0,
        ]);
        $this->notify($groupId);
    }

    public function removePicture(int $userId, int $groupId): void
    {
        $this->ownedGroup($userId, $groupId);
        $this->groups->removeProfilePicture($groupId);
        $this->notify($groupId);
    }

    public function addMembers(int $userId, int $groupId, array $memberIds): array
    {
        $group = $this->memberGroup($userId, $groupId);
        $this->onlyGroups($group);

        $current = $this->groups->memberIdsByJoining($groupId);
        $added = $this->checkInvitable($userId, array_diff(array_map('intval', $memberIds), $current), count($current));

        $this->groups->addMembers($groupId, $added);
        foreach ($added as $memberId) {
            $this->systemMessage($groupId, $memberId, MessageTypeEnum::JOINED);
        }
        $this->notify($groupId);

        return $added;
    }

    public function removeMember(int $userId, int $groupId, int $memberId): void
    {
        $group = $this->ownedGroup($userId, $groupId);

        if ($memberId === $userId) {
            $this->fail('user', 'Leave the group instead of removing yourself.');
        }
        if (! in_array($memberId, $this->groups->memberIdsByJoining($group->id), true)) {
            abort(404);
        }

        $this->groups->removeMember($groupId, $memberId);
        $this->systemMessage($groupId, $memberId, MessageTypeEnum::KICKED);
        $this->notify($groupId);
        event(new PrivateWebsocket($memberId, 'group.removed', ['group_id' => $groupId]));
    }

    public function leave(int $userId, int $groupId): void
    {
        $group = $this->memberGroup($userId, $groupId);
        $this->onlyGroups($group);

        $this->groups->removeMember($groupId, $userId);
        $remaining = $this->groups->memberIdsByJoining($groupId);

        // The group goes to the member who has been there the longest
        if ((int) $group->creator_id === $userId && $remaining !== []) {
            $this->groups->setOwner($groupId, $remaining[0]);
        }

        if ($remaining !== []) {
            $this->systemMessage($groupId, $userId, MessageTypeEnum::LEFT);
            $this->notify($groupId);
        }
        event(new PrivateWebsocket($userId, 'group.removed', ['group_id' => $groupId]));
    }

    public function mute(int $userId, int $groupId, ?int $minutes): void
    {
        $this->memberGroup($userId, $groupId);

        $until = match (true) {
            $minutes === 0 => null,
            $minutes === null => self::FOREVER,
            default => now()->addMinutes($minutes),
        };

        $this->groups->updateMemberSettings($groupId, $userId, ['muted_until' => $until]);
        $this->notifyUser($userId, $groupId);
    }

    public function pin(int $userId, int $groupId, bool $pinned): void
    {
        $this->memberGroup($userId, $groupId);
        $this->groups->updateMemberSettings($groupId, $userId, ['pinned_at' => $pinned ? now() : null]);
        $this->notifyUser($userId, $groupId);
    }

    public function clearHistory(int $userId, int $groupId): void
    {
        $this->memberGroup($userId, $groupId);
        $this->groups->updateMemberSettings($groupId, $userId, ['last_deleted_at' => now()]);
        $this->notifyUser($userId, $groupId);
    }

    private function memberGroup(int $userId, int $groupId): Group
    {
        $group = Group::find($groupId);

        if ($group === null || ! in_array($userId, $this->groups->memberIdsByJoining($groupId), true)) {
            abort(404);
        }

        return $group;
    }

    private function ownedGroup(int $userId, int $groupId): Group
    {
        $group = $this->memberGroup($userId, $groupId);
        $this->onlyGroups($group);
        abort_unless((int) $group->creator_id === $userId, 403, 'Only the boss of the group can do this.');

        return $group;
    }

    private function onlyGroups(Group $group): void
    {
        if ((int) $group->type !== GroupTypeEnum::GROUP->value) {
            $this->fail('group', 'Private conversations have no members to manage.');
        }
    }

    /**
     * Only friends of the user, at most MAX_MEMBERS together with `$alreadyIn`.
     */
    private function checkInvitable(int $userId, array $memberIds, int $alreadyIn): array
    {
        $memberIds = array_values(array_unique($memberIds));

        foreach ($memberIds as $memberId) {
            if (! $this->friends->connectionBetween($userId, $memberId)?->is_accepted) {
                $this->fail('user_ids', 'You can only add your friends.');
            }
        }
        if ($alreadyIn + count($memberIds) > self::MAX_MEMBERS) {
            $this->fail('user_ids', 'A group can have at most '.self::MAX_MEMBERS.' members.');
        }

        return $memberIds;
    }

    private function systemMessage(int $groupId, int $userId, MessageTypeEnum $type): void
    {
        $this->messages->sendMessage(['group_id' => $groupId, 'user_id' => $userId, 'message' => ''], $type->value, true);
    }

    private function notify(int $groupId): void
    {
        foreach ($this->groups->memberIdsByJoining($groupId) as $memberId) {
            event(new PrivateWebsocket($memberId, 'group.updated', ['group_id' => $groupId]));
        }
    }

    // Own settings: only my tabs need to know
    private function notifyUser(int $userId, int $groupId): void
    {
        event(new PrivateWebsocket($userId, 'group.updated', ['group_id' => $groupId]));
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => $message]);
    }
}
