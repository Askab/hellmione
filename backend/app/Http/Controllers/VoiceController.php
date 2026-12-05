<?php

namespace App\Http\Controllers;

use App\Events\PrivateWebsocket;
use App\Services\Interfaces\Common\ICacheService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Voice\IVoiceValidator;
use Illuminate\Http\Request;

class VoiceController extends Controller
{
    public function __construct(
        protected IGroupService $groupService,
        protected IUserService $userService,
        protected IVoiceValidator $validator,
        protected ICacheService $cacheService
    ){}

    public function joinCall(Request $request) {

        $validatedData = $this->validator->validateJoin($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $currentUser = $this->userService->getCurrentUser();

        $memberIds = $this->groupService->getGroupMemberIds($validatedData['data']['group_id']);

        if($memberIds->contains($currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        // Handle cache
        $cacheResult = $this->cacheService->joinCall($validatedData['data']['group_id']);
        
        $this->handleEvent($memberIds, 'join', $validatedData['data']['group_id']);

        return response()->json([
            'error' => false,
            'data' => [
                'started_at' => $cacheResult['startTime'],
                'participants' => $cacheResult['userCount']
            ]
        ]);
    }

    public function leaveCall(Request $request) {

        $validatedData = $this->validator->validateLeave($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];
        $userId = $validatedData['data']['user_id'];

        $memberIds = $this->groupService->getGroupMemberIds($groupId);

        if($memberIds->contains($userId) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        // Handle cache
        $cacheResult = $this->cacheService->leaveCall($groupId, $userId);

        $this->handleEvent(
            $memberIds, 
            'leave', 
            $validatedData['data']['group_id'], 
            $validatedData['data']['user_id']
        );

        return response()->json([
            'error' => false,
            'data' => [
                'participants' => $cacheResult['userCount']
            ]
        ]);
    }

    protected function handleEvent($memberIds, $type, $groupId, $userId = null) {

        $userId = $userId ?? $this->userService->getCurrentUser()->id;

        foreach($memberIds as $memberId) {

            broadcast(new PrivateWebsocket($memberId, [
                'error' => false,
                    'data' => [
                        'type' => 'voice.' . $type,
                        'data' => [
                            'group_id' => $groupId,
                            'user_id' => $userId
                        ]
                    ]
            ]));
        }
    }
}
