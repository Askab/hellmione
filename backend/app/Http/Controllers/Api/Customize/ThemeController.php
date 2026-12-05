<?php

namespace App\Http\Controllers\Api\Customize;

use App\Http\Controllers\Controller;
use App\Http\Resources\ThemeResource;
use App\Services\Interfaces\Customize\IThemeService;
use App\Validators\Interfaces\Customize\IThemeValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ThemeController extends Controller
{
    public function __construct(
        protected IThemeService $service,
        protected IThemeValidator $validator
    ) {}

    /**
     * System themes + the user's own themes, and which one is active.
     */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        return response()->json([
            'themes' => ThemeResource::collection($this->service->getAvailableForUser($userId)),
            'active_theme_id' => $this->service->getActiveForUser($userId)?->id,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validator->validateApiTheme($request);

        $theme = $this->service->createForUser($request->user()->id, $data['name'], $data['data']);

        abort_if($theme === null, 500);

        return (new ThemeResource($theme->refresh()))->response()->setStatusCode(201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $data = $this->validator->validateApiTheme($request);
        $userId = $request->user()->id;

        // System themes and other users' themes are read-only
        abort_unless($this->service->isEditableByUser($userId, $id), 403);
        abort_unless($this->service->updateForUser($userId, $id, $data['name'], $data['data']), 500);

        return (new ThemeResource($this->service->getById($id)))->response()->setStatusCode(200);
    }

    public function activate(Request $request, int $id): JsonResponse
    {
        abort_unless($this->service->activateForUser($request->user()->id, $id), 404);

        return response()->json(['active_theme_id' => $id]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $userId = $request->user()->id;

        abort_unless($this->service->isEditableByUser($userId, $id), 403);
        abort_unless($this->service->deleteForUser($userId, $id), 500);

        return response()->json([
            'active_theme_id' => $this->service->getActiveForUser($userId)?->id,
        ]);
    }
}
