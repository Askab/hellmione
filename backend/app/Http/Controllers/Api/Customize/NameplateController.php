<?php

namespace App\Http\Controllers\Api\Customize;

use App\Http\Controllers\Controller;
use App\Http\Resources\FileUrl;
use App\Services\Interfaces\Customize\INameplateService;
use App\Validators\Interfaces\Customize\INameplateValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NameplateController extends Controller
{
    public function __construct(
        protected INameplateService $service,
        protected INameplateValidator $validator
    ) {}

    /**
     * Uploads (or replaces) the current user's nameplate banner.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validator->validateUpload($request);

        $nameplate = $this->service->setForUser($request->user()->id, $data['image']);

        abort_if($nameplate === null, 500);

        return response()->json(['nameplate_url' => FileUrl::for($nameplate->file_id)]);
    }

    public function destroy(Request $request): JsonResponse
    {
        abort_unless($this->service->removeForUser($request->user()->id), 404);

        return response()->json(null, 204);
    }
}
