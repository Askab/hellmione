<?php

namespace App\Http\Controllers\Api\Emoji;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\Emoji\IGifService;
use App\Validators\Interfaces\Emoji\IGifValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * The GIF picker (Klipy): trending, search, category tiles and the user's favourites.
 * GIFs are { id, title, url (video for messages), preview_url (small video), poster_url, width, height }.
 */
class GifController extends Controller
{
    public function __construct(
        protected IGifService $gifService,
        protected IGifValidator $validator,
    ) {}

    public function trending(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiPage($request);

        return response()->json($this->gifService->trending((int) ($data['page'] ?? 1)));
    }

    public function search(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiSearch($request);

        return response()->json($this->gifService->search($data['q'], (int) ($data['page'] ?? 1)));
    }

    public function categories(): JsonResponse
    {
        return response()->json(['categories' => $this->gifService->categories()]);
    }

    public function favorites(Request $request): JsonResponse
    {
        return response()->json(['items' => $this->gifService->favorites($request->user()->id)]);
    }

    public function addFavorite(Request $request, string $id): JsonResponse
    {
        $gif = $this->validator->validateApiFavorite($request->merge(['id' => $id]));

        $this->gifService->addFavorite($request->user()->id, $gif);

        return response()->json(null, 204);
    }

    public function removeFavorite(Request $request, string $id): JsonResponse
    {
        $this->gifService->removeFavorite($request->user()->id, $id);

        return response()->json(null, 204);
    }
}
