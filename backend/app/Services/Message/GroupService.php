<?php

namespace App\Services\Message;

use App\Events\PrivateWebsocket;
use App\Models\Group;
use App\Repositories\Interfaces\Message\IGroupRepository;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;

class GroupService implements IGroupService
{
    public function __construct(
        protected IGroupRepository $repository,
        protected IProfilePictureService $profilePictureService,
        protected IUserService $userService
    ) {}

    public function getUsersGroups(array $parameters): Collection
    {

        return $this->repository->getUsersGroups($parameters);
    }

    public function getAll(): Collection
    {

        return $this->repository->getAll();
    }

    public function getAllByUserId(array $parameters, array $searchData = []): Collection
    {

        return $this->repository->getAllByUserId($parameters, $searchData);
    }

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id, array $parameters = []): ?Group
    {

        return $this->repository->getById($id, $parameters);
    }

    public function getOrCreateGroup(array $data, array $memberIds): ?Group
    {

        $group = $this->repository->getOrCreateGroup($data, $memberIds);

        /**
         * Profile Picture
         */
        if (isset($data['profile_picture_id'])) {

            $data['profile_picture_id'] = (int) $data['profile_picture_id'];

            $this->profilePictureService->refresh([
                'file_id' => $data['profile_picture_id'],
                'profile_pictureable_id' => $group->id,
                'profile_pictureable_type' => Group::class,
                'profile_picture_border_id' => $data['profile_picture_border_id'] ?? 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return $group;
    }

    public function getTheFreshestGroup(array $parameters): ?Group
    {

        return $this->repository->getTheFreshestGroup($parameters);
    }

    public function getOnlyGroupIdsAndNames(): SupportCollection
    {

        return $this->repository->getOnlyGroupIdsAndNames();
    }

    public function getGroupMembers(int $id): Collection
    {

        return $this->repository->getGroupMembers($id);
    }

    public function getGroupMemberIds(int $id): SupportCollection
    {

        return $this->repository->getGroupMemberIds($id);
    }

    public function getMembersWhoCanJoin(int $groupId): Collection
    {

        return $this->repository->getMembersWhoCanJoin($groupId);
    }

    public function getUserMentionCount(int $groupId, int $userId): int
    {

        return $this->repository->getUserMentionCount($groupId, $userId);
    }

    public function getPinnedMessages(array $data): Collection
    {

        return $this->repository->getPinnedMessages($data);
    }

    public function getFiles(int $groupId): Collection
    {

        return $this->repository->getFiles($groupId);
    }

    public function checkUserIsMember(int $groupId, int $userId): bool
    {

        return $this->repository->checkUserIsMember($groupId, $userId);
    }

    public function getMutualGroups(int $otherUserId): Collection
    {

        $currentUserId = $this->userService->getCurrentUser()->id;

        return $this->repository->getMutualGroups($currentUserId, $otherUserId);
    }

    public function create(array $data): ?Group
    {

        $model = $this->repository->create($data);

        if ($model !== null) {
            return $model;
        }

        return null;
    }

    public function createGroupWithMembers(array $data, array $memberIds): ?Group
    {

        $group = $this->repository->createGroupWithMembers($data, $memberIds);

        /**
         * Profile Picture
         */
        if (isset($data['profile_picture_id'])) {

            $data['profile_picture_id'] = (int) $data['profile_picture_id'];

            $this->profilePictureService->refresh([
                'file_id' => $data['profile_picture_id'],
                'profile_pictureable_id' => $group->id,
                'profile_pictureable_type' => Group::class,
                'profile_picture_border_id' => $data['profile_picture_border_id'] ?? 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return $group;
    }

    /**
     * Refreshes the last read at timestamp for a user in a group.
     *
     * @param  int  $groupId  The ID of the group.
     * @param  int  $userId  The ID of the user to refresh the last read at timestamp for.
     * @return bool True if the last read at timestamp was successfully refreshed, false otherwise.
     */
    public function refreshLastReadAt(int $groupId, int $userId): bool
    {

        return $this->repository->refreshLastReadAt($groupId, $userId);
    }

    public function update(int $id, array $data): bool
    {

        if ($this->repository->update($id, $data)) {

            /**
             * Profile Picture
             */
            if (isset($data['profile_picture_id'])) {

                $data['profile_picture_id'] = (int) $data['profile_picture_id'];

                $this->profilePictureService->refresh([
                    'file_id' => $data['profile_picture_id'],
                    'profile_pictureable_id' => $id,
                    'profile_pictureable_type' => Group::class,
                    'profile_picture_border_id' => $data['profile_picture_border_id'] ?? 0,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            $data['id'] = $id;

            // Send a WS event to all users
            foreach ($this->repository->getGroupMemberIds($id) as $memberId) {

                event(new PrivateWebsocket($memberId, 'group.updated', ['group_id' => $id]));
            }

            return true;
        }

        return false;
    }

    public function delete(int $id): bool
    {

        if ($this->repository->delete($id)) {

            return true;
        }

        return false;
    }

    public function deleteMessages(int $groupId, int $userId): bool
    {

        return $this->repository->deleteMessages($groupId, $userId);
    }

    public function addMember(int $groupId, int $userId): bool
    {

        return $this->repository->addMember($groupId, $userId);
    }

    public function addMemberMass(int $groupId, array $userIds): bool
    {

        return $this->repository->addMemberMass($groupId, $userIds);
    }

    public function removeMember(int $groupId, int $userId): bool
    {

        return $this->repository->removeMember($groupId, $userId);
    }

    public function removeMemberMass(int $groupId, array $userIds): bool
    {

        return $this->repository->removeMemberMass($groupId, $userIds);
    }

    public function pinToSidebar(int $groupId, bool $action): bool
    {

        $currentUserId = $this->userService->getCurrentUser()->id;

        return $this->repository->pinToSidebar($groupId, $currentUserId, $action);
    }

    public function mute(int $groupId, int $interval): bool
    {

        $currentUserId = $this->userService->getCurrentUser()->id;

        if ($interval == 0) {

            return $this->repository->mute($currentUserId, $groupId, null);
        } else {
            $now = new \DateTime;

            // Minutes
            $mutedUntil = $now->add(new \DateInterval("PT{$interval}M"));

            return $this->repository->mute($currentUserId, $groupId, $mutedUntil);
        }
    }

    public function getSidebarGroups(int $userId): Collection
    {

        return $this->repository->getSidebarGroups($userId);
    }

    public function getGroupIdsByUserId(int $userId): array
    {

        return $this->repository->getGroupIdsByUserId($userId);
    }

    public function getOrCreateConversation(int $userId, int $otherUserId): Group
    {
        return $this->repository->findConversation($userId, $otherUserId)
            ?? $this->repository->createConversation($userId, $otherUserId);
    }
}
