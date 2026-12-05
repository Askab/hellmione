<?php

namespace App\Http\Controllers;

use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\User\IUserValidator;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class UserController extends Controller
{
    public function __construct(
        protected IUserService $service,
        protected IUserValidator $validator,
        protected IGroupService $groupService
    ) { }

    public function getProfile(Request $request): JsonResponse {

        $validatedData = $this->validator->validateGetProfile($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $otherUserId = $validatedData['data']['user_id'];

        $user = $this->service->getById($otherUserId);
        $mutualFriends = $this->service->getUsersMutualFriends($user->id);
        $mutualGroups = $this->groupService->getMutualGroups($user->id);
        $friendStatus = $this->service->getFriendStatus($otherUserId);

        return response()->json([
            'error' => false,
            'data' => [
                'user' => $user,
                'mutual_friends' => $mutualFriends,
                'mutual_groups' => $mutualGroups,
                'friend_status' => $friendStatus
            ]
        ]);
    }

    public function getFriends(): JsonResponse {
        
        $friends = $this->service->getUsersFriends();

        return response()->json([
            'error' => false,
            'data' => $friends
        ]);
    }

    public function getPendingFriends(): JsonResponse {
        
        $pendingFriends = $this->service->getUsersPendingFriendRequests();

        return response()->json([
            'error' => false,
            'data' => $pendingFriends
        ]);
    }

    public function sendFriendRequestById(Request $request): JsonResponse {

        $validatedData = $this->validator->validateSendFriendRequestById($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->sendFriendRequestById($validatedData['data']['user_id']);

        if($result === false) {

            return response()->json([
                'error' => true,
                'data' => [ 'messages' => [ __('common/user.user-not-found') ] ]
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }

    public function sendFriendRequest(Request $request): JsonResponse {

        $validatedData = $this->validator->validateSendFriendRequest($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->sendFriendRequest($validatedData['data']['email']);

        if($result === false) {

            return response()->json([
                'error' => true,
                'data' => [ 'messages' => [ __('common/user.user-not-found') ] ]
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }

    public function acceptFriendRequest(Request $request): JsonResponse {

        $validatedData = $this->validator->validateAcceptFriendRequest($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->acceptFriendRequest($validatedData['data']['user_id']);

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }

    public function declineFriendRequest(Request $request): JsonResponse {

        $validatedData = $this->validator->validateDeclineFriendRequest($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->declineFriendRequest($validatedData['data']['user_id']);

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }

    public function cancelFriendRequest(Request $request): JsonResponse {

        $validatedData = $this->validator->validateCancelFriendRequest($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->cancelFriendRequest($validatedData['data']['user_id']);

        if($result === false) {

            return response()->json([
                'error' => true,
                'data' => [ 'messages' => [ __('common/user.user-not-found') ] ]
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }

    public function removeFriend(Request $request): JsonResponse {

        $validatedData = $this->validator->validateRemoveFriend($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->removeFriend($validatedData['data']['user_id']);

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }

    public function getFiles(): JsonResponse {
        
        $files = $this->service->getUsersFiles();

        return response()->json([
            'error' => false,
            'data' =>['files' => $files ]
        ]);
    }

    public function setStatus(Request $request) {

        $this->service->setStatus(intval($request->id));

        return response()->json([
            'error' => false,
            'data' => [
                'status' => $this->service->getCurrentUser()->status
            ]
        ]);
    }

    public function update(Request $request): JsonResponse {

        $validatedData = $this->validator->validateUpdate($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $id = $this->service->getCurrentUser()->id;

        $message = $this->service->update($id, $validatedData['data']);

        return response()->json([
            'error' => false,
            'data' => $message
        ]);
    }

    public function passwordUpdate(Request $request) {

        $validatedData = $this->validator->validatePasswordUpdate($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $result = $this->service->updatePassword($validatedData['data']);

        if($result == 1){
            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.wrong-password') ]
                ]
            ], 400);
        }

        if($result == 2){
            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.same-password') ]
                ]
            ], 400);
        }

        if($result == 3){
            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.passwords-dont-match') ]
                ]
            ], 400);
        }

        if($result == 4){
            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.db-error') ]
                ]
            ], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $result
        ]);
    }
}
