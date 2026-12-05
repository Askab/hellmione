<?php

namespace App\Http\Controllers\Message;

use App\Events\PrivateWebsocket;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Message\IMessageValidator;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;
use Illuminate\Support\Facades\Auth;

class MessageController extends Controller
{
    public function __construct(
        protected IMessageService $service,
        protected IGroupService $groupService,
        protected IMessageValidator $validator,
        protected IUserService $userService
    ) {}

    public function create(Request $request): JsonResponse
    {
        $currentUser = $this->userService->getCurrentUser();

        $validatedData = $this->validator->validateNew($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        if(
            $this->groupService->checkUserIsMember(
                $validatedData['data']['group_id'], 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $validatedData['data']['user_id'] = Auth::user()->id;

        $message = $this->service->sendMessage(data: $validatedData['data'], includeCurrentUser: true);

        return response()->json([
            'error' => false,
            'data' => $message
        ]);
    }

    public function getMessagesByScrolling(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validateScroll($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];
        $timestamp = $validatedData['data']['last_message_id'];

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->groupService->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $messages = $this->service->getMessagesByScrolling($groupId, $timestamp);

        return response()->json([
            'error' => false,
            'data' => $messages
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validateSearch($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $messages = $this->service->search($validatedData['data']['group_id'], $validatedData['data']['query']);

        return response()->json([
            'error' => false,
            'data' => $messages
        ]);
    }

    public function pin(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validatePin($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $pin = $this->service->togglePin($validatedData['data']);

        $pin->status = ($pin->id == null) ? 'removed' : 'added';

        if($pin->status == 'added') {

            $this->service->sendMessage([
                'group_id' => $validatedData['data']['group_id'],
                'user_id' => $this->userService->getCurrentUser()->id,
                'created_at' => now(),
                'updated_at' => now()
            ], 5, true);
        }

        return response()->json([
            'error' => false,
            'data' => $pin
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validateUpdate($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $id = $validatedData['data']['id'];
        unset($validatedData['data']['id']);

        $message = $this->service->update($id, $validatedData['data']);

        return response()->json([
            'error' => false,
            'data' => $message
        ]);
    }

    public function seenNow(Request $request): JsonResponse {

        $validatedData = $this->validator->validateSeenNow($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->groupService->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $seenActionResult = $this->service->handleSeenAt($groupId);

        return response()->json([
            'error' => false,
            'data' => $seenActionResult
        ]);
    }

    public function delete(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validateDelete($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $id = $validatedData['data']['id'];

        $message = $this->service->delete($id);

        return response()->json([
            'error' => false,
            'data' => $message
        ]);
    }

    public function deleteAttachment(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validateDeleteAttachment($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        if($this->service->deleteAttachment($validatedData['data']))
        {
            return response()->json([
                'error' => false,
                'data' => __('common/message.attachment-deleted')
            ]);

        } else {

            return response()->json([
                'error' => true,
                'data' => __('common/message.attachment-not-deleted')
            ]);
        }
    }

    public function typing(Request $request): JsonResponse
    {
        $validatedData = $this->validator->validateTyping($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $groupId = $validatedData['data']['group_id'];

        $currentUser = $this->userService->getCurrentUser();

        if(
            $this->groupService->checkUserIsMember(
                $groupId, 
                $currentUser->id) === false){
            
            return response()->json([
                'error' => true,
                'data' => __('common/group.you-are-not-member')
            ], 400);
        }

        $typingActionResult = $this->service->handleTyping($groupId);

        return response()->json([
            'error' => false,
            'data' => $typingActionResult
        ]);
    }
}