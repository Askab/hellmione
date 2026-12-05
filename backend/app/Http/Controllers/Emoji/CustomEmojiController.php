<?php

namespace App\Http\Controllers\Emoji;

use App\Services\Interfaces\Emoji\ICustomEmojiService;
use App\Validators\Interfaces\Emoji\ICustomEmojiValidator;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;

class CustomEmojiController extends Controller
{
    public function __construct(
        protected ICustomEmojiService $service,
        protected ICustomEmojiValidator $validator
    )
    {}
	
    public function all(): JsonResponse
    {
        return response()->json([
            'error' => false,
            'data' => $this->service->getAll()
        ]);
    }
	
	/**
	* Creates a CustomEmoji
	*
	* @param Request
	* @return JsonResponse
	*/
	public function create(Request $request): JsonResponse
    {
        $validationResult = $this->validator->validateNew($request);

        if($validationResult['error']){

            return response()->json([
                'error' => true,
                'messages' => $validationResult['data']
            ]);
        }

        $actionResult = $this->service->create($validationResult['data']);

        if($actionResult){

            return response()->json([
                'error' => false,
                'message' => __('common/crud.action-success')
            ]);

        } else {

            return response()->json([
                'error' => true,
                'message' => __('common/crud.action-failed')
            ]);
        }
    }
	
	/**
	* Updates a CustomEmoji
	*
	* @param Request
	* @return JsonResponse
	*/
    public function update(Request $request): JsonResponse
    {
        $validationResult = $this->validator->validateUpdate($request);

        if($validationResult['error']){

            return response()->json([
                'error' => true,
                'messages' => $validationResult['data']
            ]);
        }

        $id = $validationResult['data']['id'];
        unset($validationResult['data']['id']);

        $actionResult = $this->service
            ->update($id, $validationResult['data']);

        if($actionResult){

            return response()->json([
                'error' => false,
                'message' => __('common/crud.action-success')
            ]);

        } else {

            return response()->json([
                'error' => true,
                'message' => __('common/crud.action-failed')
            ]);
        }
    }
	
	/**
	* Deletes a CustomEmoji
	*
	* @param Request
	* @return JsonResponse
	*/
    public function delete(Request $request): JsonResponse
    {
        $validationResult = $this->validator->validateDelete($request);

        if(isset($validationResult['error']) && $validationResult['error'] === true){

            return response()->json([
                'error' => true,
                'messages' => $validationResult['data']
            ], 400);
        }

        $id = $validationResult['data']['id'];

        unset($validationResult['data']['id']);

        $publication = $this->service->getById($id);

        if($publication == null){
            return response()->json([
                'error' => true,
                'message' => __('common/crud.action-failed')
            ]);
        }

        $actionResult = $this->service->delete($id);

        if($actionResult){
            return response()->json([
                'error' => false,
                'message' => __('common/crud.action-success')
            ]);
        } else {
            return response()->json([
                'error' => true,
                'message' => __('common/crud.action-failed')
            ]);
        }
    }
}