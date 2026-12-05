<?php

namespace App\Http\Controllers\File;

use App\Services\Interfaces\File\IFileService;
use App\Validators\Interfaces\File\IFileValidator;

use App\Http\Controllers\Controller;

use DragonCode\Support\Facades\Filesystem\File;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Illuminate\Support\Facades\Auth;

class FileController extends Controller
{
    public function __construct(
        protected IFileService $service,
        protected IFileValidator $validator
    ) {}
	
	public function upload(Request $request): JsonResponse {

        $validatedData = $this->validator->validateUpload($request);

        if($validatedData['error'] === true){

            return response()->json($validatedData['data'], 400);
        }

        $uploadedFile = current($request->allFiles());

        $customPath = (isset($validatedData['data']['path']) ? $validatedData['data']['path'] . '/' : '');

        $filestoreData = $this->service->store($uploadedFile, $customPath);

        $name = $customPath . $filestoreData['data']['filename'];

        $createData = [
            'uploader_id'   => Auth::user()->id,
            'name'          => $name,
            'ext'           => $filestoreData['data']['extension'],
            'size'          => $filestoreData['data']['size'],
            'created_at'   => now(),
            'updated_at'   => now()
        ];

        $fileModel = $this->service->create($createData);

        return response()->json(
            [
                'error' => false,
                'data' => [
                    'id'        => $fileModel->id,
                    'filename'  => $fileModel->name,
                    'created_at' => $fileModel->created_at
                ]
        ], 200);
    }

    public function download(Request $request) {

        $validationResult = $this->validator->validateDownload($request);

        if($validationResult['error']){

            return response()->json($validationResult['data'], 400);
        }

        $id = $validationResult['data']['id'];

        if($id == 0){
            return abort(404);
        }

        $fileModel = $this->service->getById($id);

        $filePath = $this->service->getFullFilePathForReading($fileModel);

        if(!$fileModel || !File::exists($filePath)){

            return response()->json([
                'error' => true,
               'messages' => [__('common/file.file-not-found')]
            ], 404);
        }

        while (ob_get_level() > 0) {
            ob_end_clean();
        }

        return response()->download($filePath, $fileModel->name, [
            'Content-Transfer-Encoding' => 'binary',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    public function preview(int $id) {

        if($id == 0){
            return abort(404);
        }

        $fileModel = $this->service->getById($id);

        if($fileModel == null){

            return response()->json([
                'error' => true,
               'messages' => [__('common/file.file-not-found')]
            ], 404);
        }

        $filePath = $this->service->getFullFilePathForReading($fileModel);

        return response()->file($filePath);
    }
	
	/**
	* Updates a File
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
	* Deletes a File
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
