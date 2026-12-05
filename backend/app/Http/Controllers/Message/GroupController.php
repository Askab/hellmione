<?php

namespace App\Http\Controllers\Message;

use App\Enums\GroupTypeEnum;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Message\IGroupValidator;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Cache;

class GroupController extends Controller
{
    public function __construct(
        protected IGroupService $service,
        protected IMessageService $messageService,
        protected IGroupValidator $validator,
        protected IUserService $userService
    ) {}

    public function getAll() : JsonResponse {

    $currentUser = $this->userService->getCurrentUser();

        $groups = $this->service->getUsersGroups([
            'additional' => ['userId' => $currentUser->id]
        ]);

        return response()->json([
            'error' => false,
            'data' => [
                'groups' => $groups
            ]
        ], 200);
    }

    public function getGroup(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGet($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];
        $currentUser = $this->userService->getCurrentUser();

        $group = $this->service->getById(
            $groupId, 
            ['additional' => ['userId' => $currentUser->id]]
        );
        
        if($group === null){
            return response()->json([
                'error' => true,
                'data' => __('common/group.group-not-found')
            ], 404);
        }

        if($this->userService->setLastGroupId($group->id) == false){

            return response()->json([
                'error' => true,
                'data' => __('common/user.last-group-id-not-set')
            ]);
        }

        $usersInCall = Cache::get("room_users_{$group->id}", []);

        return response()->json([
            'error' => false,
            'data' => [
                'group' => $group,
                'users_in_call' => $usersInCall
            ]
        ], 200);
    }

    public function getOrCreateConversation(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGetOrCreateConversation($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $currentUserId = $this->userService->getCurrentUser()->id;

        $data = $validatedData['data'];

        $memberIds = $data['member_id'];
        $memberIds[] = $currentUserId;
        unset($data['member_id']);

        $data['name'] = '#Private Chat#'; //TODO
        $data['type'] = GroupTypeEnum::CONVERSATION->value;
        $data['creator_id'] = $currentUserId;

        //$usersInCall = Cache::get("room_users_{$group->id}", []);

        return response()->json([
            'error' => false,
            'data' => [
                'group' => $this->service->getOrCreateGroup($data, $memberIds),
                'users_in_call' => []
            ]
        ]);
    }

    public function getGroupMembers(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGetGroupMembers($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->service->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $this->service->getGroupMembers($groupId)
        ], 200);
    }
	
	public function getMembersWhoCanJoin(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGetMembersWhoCanJoin($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->service->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $this->service->getMembersWhoCanJoin($groupId)
        ], 200);
    }

    public function getPinnedMessages(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGetPinnedMessages($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->service->checkUserIsMember(
                $validatedData['data']['group_id'], 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $this->service->getPinnedMessages($validatedData['data'])
        ]);
    }

    public function getFiles(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGetFiles($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->service->checkUserIsMember(
                $validatedData['data']['group_id'], 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $this->service->getFiles($validatedData['data']['group_id'])
        ]);
    }

    public function createGroup(Request $request): JsonResponse {

        $validatedData = $this->validator->validateNew($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $currentUserId = $this->userService->getCurrentUser()->id;

        $data = $validatedData['data'];

        $memberIds = (isset($data['member_id'])) ? $data['member_id'] : [];
        $memberIds[] = $currentUserId;
        unset($data['member_id']);

        $groupData['name'] = $data['group_name'];
        $groupData['title'] = $data['group_title'] ?? ''; 
        $groupData['description'] = $data['group_description'] ?? '';
        $groupData['type'] = GroupTypeEnum::GROUP->value;
        $groupData['creator_id'] = $currentUserId;
        $groupData['profile_picture_id'] = $data['profile_picture_id'] ?? 0;

        return response()->json([
            'error' => false,
            'data' => [
                'group' => $this->service->createGroupWithMembers($groupData, $memberIds),
                'users_in_call' => []
            ]
        ]);
    }

    public function updateGroup(Request $request): JsonResponse {

        $validatedData = $this->validator->validateUpdate($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['id'];
        $data = $validatedData['data'];

        $groupData['name'] = $data['group_name'];
        $groupData['title'] = $data['group_title'] ?? ''; 
        $groupData['description'] = $data['group_description'] ?? '';
        $groupData['profile_picture_id'] = $data['profile_picture_id'] ?? 0;

        return response()->json([
            'error' => false,
            'data' => $this->service->update($groupId, $groupData)
        ]);
    }

    public function addMembers(Request $request): JsonResponse {

        $currentUser = $this->userService->getCurrentUser();

        $validatedData = $this->validator->validateAddMembers($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];

        if(
            $this->service->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $memberIds = $validatedData['data']['user_ids'];

        if($this->service->addMemberMass($groupId, $memberIds)){

            foreach($memberIds as $memberId) {

                $this->messageService->sendMessage([
                    'group_id' => $groupId,
                    'user_id' => $memberId,
                    'created_at' => now(),
                    'updated_at' => now()
                ], 2, true);
            }

            return response()->json([
                'error' => false,
                'data' => __('common/group.members-added')
            ], 200);

        } else {

            return response()->json([
                'error' => true,
                'data' => __('common/group.members-not-added')
            ], 400);
        }
    }

    public function removeMembers(Request $request): JsonResponse {

        $currentUser = $this->userService->getCurrentUser();

        $validatedData = $this->validator->validateRemoveMembers($request);

        $groupId = $validatedData['data']['group_id'];

        if(
            $this->service->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $memberIds = $validatedData['data']['user_ids'];

        foreach($memberIds as $memberId) {

            $this->messageService->sendMessage([
                'group_id' => $groupId,
                'user_id' => $memberId,
                'created_at' => now(),
                'updated_at' => now()
            ], 4, true);
        }

        if($this->service->removeMemberMass($groupId, $memberIds)){

            return response()->json([
                'error' => false,
                'data' => __('common/group.members-removed')
            ], 200);

        } else {

            return response()->json([
                'error' => true,
                'data' => __('common/group.members-not-removed')
            ], 400);
        }
    }

    public function leave(Request $request): JsonResponse {

        $currentUser = $this->userService->getCurrentUser();

        $validatedData = $this->validator->validateLeave($request);

        $groupId = $validatedData['data']['group_id'];

        if(
            $this->service->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $memberIds = $this->service->getGroupMemberIds($groupId);

        foreach($memberIds as $memberId) {

            $this->messageService->sendMessage([
                'group_id' => $groupId,
                'user_id' => $currentUser->id,
                'created_at' => now(),
                'updated_at' => now()
            ], 3, true);
        }

        if($this->service->removeMember($groupId, $currentUser->id)){

            return response()->json([
                'error' => false,
                'data' => __('common/group.you-left-group')
            ], 200);
        } else {

            return response()->json([
                'error' => true,
                'data' => __('common/group.you-not-left-group')
            ], 400);
        }
    }

    public function deleteMessages(Request $request): JsonResponse {

        $currentUser = $this->userService->getCurrentUser();

        $validatedData = $this->validator->validateDeleteMessages($request);

        $groupId = $validatedData['data']['group_id'];

        if(
            $this->service->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        if($this->service->deleteMessages($groupId, $currentUser->id)){

            return response()->json([
                'error' => false,
                'data' => __('common/group.messages-deleted')
            ], 200);
        }

        return response()->json([
            'error' => true,
            'data' => __('common/group.messages-not-deleted')
        ], 400);
    }

    public function pinToSidebar(Request $request): JsonResponse {

        $validatedData = $this->validator->validatePinToSidebar($request);

        $groupId = $validatedData['data']['group_id'];
        $action = (bool)$validatedData['data']['pin'];

        $result = $this->service->pinToSidebar($groupId, $action);

        if($result === true) {

            return response()->json([
                'error' => false,
                'data' => [
                    'status' => $action ? 'pinned' : 'unpinned'
                ]
            ], 200);
        }

        return response()->json([
            'error' => true,
            'data' => __('common/group.pinned-not-to-sidebar')
        ]);
    }

    public function mute(Request $request): JsonResponse {

        $validatedData = $this->validator->validateMute($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];
        $interval = (int)$validatedData['data']['interval']; //Minutes

        $result = $this->service->mute($groupId, $interval);

        if($result === true) {

            return response()->json([
                'error' => false,
                'data' => [
                    'interval' => $interval
                ]
            ], 200);
        }

        return response()->json([
            'error' => true,
            'data' => __('common/group.muted-not')
        ]);
    }
}