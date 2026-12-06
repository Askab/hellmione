<?php

namespace App\Http\Controllers\Api\File;

use App\Http\Controllers\Controller;
use App\Http\Resources\AttachmentResource;
use App\Services\Interfaces\File\IFileService;
use App\Validators\Interfaces\File\IFileValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Chat attachments are uploaded one by one before sending (with progress); the message
 * then refers to them by id (`file_ids`). Unsent uploads are visible to the uploader only.
 */
class AttachmentController extends Controller
{
    public function __construct(
        protected IFileService $fileService,
        protected IFileValidator $validator,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiAttachment($request);
        $upload = $data['file'];

        $file = $this->fileService->upload($upload, [
            'original_name' => mb_substr($upload->getClientOriginalName(), 0, 255),
            'mime' => mb_substr((string) $data['mime'], 0, 150),
            'is_attachment' => true,
        ]);

        abort_if($file === null, 500, 'The file could not be stored.');

        return (new AttachmentResource($file))->response()->setStatusCode(201);
    }
}
