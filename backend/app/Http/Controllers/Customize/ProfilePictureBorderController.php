<?php

namespace App\Http\Controllers\Customize;

use App\Services\Interfaces\Customize\IProfilePictureBorderService;
use App\Validators\Interfaces\Customize\IProfilePictureBorderValidator;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;

class ProfilePictureBorderController extends Controller
{
    public function __construct(
        protected IProfilePictureBorderService $service,
        protected IProfilePictureBorderValidator $validator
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
	* Creates a ProfilePictureBorder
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
	* Updates a ProfilePictureBorder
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
	* Deletes a ProfilePictureBorder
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
