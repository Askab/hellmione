<?php

namespace App\Http\Controllers\Api\Emoji;

use App\Http\Controllers\Controller;
use App\Http\Resources\CustomEmojiResource;
use App\Services\Interfaces\Emoji\ICustomEmojiService;
use App\Validators\Interfaces\Emoji\ICustomEmojiValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Server-wide custom emoticons (`:name:` in chat).
 */
class CustomEmojiController extends Controller
{
    public function __construct(
        protected ICustomEmojiService $service,
        protected ICustomEmojiValidator $validator
    ) {}

    public function index(): AnonymousResourceCollection
    {
        return CustomEmojiResource::collection($this->service->getAll());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiNew($request);

        $emoji = $this->service->createFromUpload($data['name'], $data['image']);

        abort_if($emoji === null, 500);

        return (new CustomEmojiResource($emoji))->response()->setStatusCode(201);
    }

    public function updateImage(Request $request, int $id): JsonResponse
    {
        abort_if($this->service->getById($id) === null, 404);

        $data = $this->validator->validateApiImage($request);

        abort_unless($this->service->replaceImage($id, $data['image']), 500);

        return (new CustomEmojiResource($this->service->getById($id)))->response()->setStatusCode(200);
    }

    public function destroy(int $id): JsonResponse
    {
        abort_if($this->service->getById($id) === null, 404);
        abort_unless($this->service->delete($id), 500);

        return response()->json(null, 204);
    }
}
