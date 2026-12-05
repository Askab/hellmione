<?php

namespace App\Http\Controllers\User;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\User\IUserValidator;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;

class UserController extends Controller
{
    public function __construct(
        protected IUserService $service,
        protected IUserValidator $validator
    )
    {}
	
	/**
	* Returns the index View
	*
	* @param Request
	* @return View
	*/
    public function index(Request $request) : View 
    {
		return view('pages/index', [
			
        ]);
    }
	
	/**
	* Creates a User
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
	* Updates a User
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
	* Deletes a User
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
