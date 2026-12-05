<?php

namespace App\Http\Controllers\Emoji;

use App\Services\Interfaces\Emoji\IMessageReactionService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Emoji\IMessageReactionValidator;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;

class MessageReactionController extends Controller
{
    public function __construct(
        protected IMessageReactionService $service,
        protected IMessageService $messageService,
        protected IMessageReactionValidator $validator,
        protected IUserService $userService
    ) {}
	
	public function toggle(Request $request)
    {
        $currentUser = $this->userService->getCurrentUser();

        $validatedData = $this->validator->validateToggle($request);

        if($validatedData['error'] === true){
            return response()->json(['status' => 'error', 'message' => $validatedData['message']]);
        }

        $data = $validatedData['data'];
        $data['user_id'] = $currentUser->id;

        $model = $this->service->toggle($data);

        $data['status'] = ($model->id == null) ? 'removed' : 'added';

        $this->service->sendReaction($data);

        return response()->json([
            'message_id' => $data['message_id'],
            'emoji' => $data['emoji'],
            'status' => $data['status']
        ]);
    }

    public function getReactionsFor(Request $request): JsonResponse   
    {
        $validatedData = $this->validator->validateGetReactions($request);

        if($validatedData['error'] === true){
            return response()->json(['status' => 'error', 'message' => $validatedData['message']]);
        }

        $messageId = $validatedData['data']['message_id'];

        return response()->json([
            'data' => $this->messageService->getMessageReactions($messageId)
        ]);
    }
}