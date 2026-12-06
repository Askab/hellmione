<?php

namespace App\Http\Controllers\Api\Message;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupFileResource;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Validators\Interfaces\Message\IMessageValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * The files sent in a group (the "Files" window): search, filters and paging.
 */
class GroupFileController extends Controller
{
    public function __construct(
        protected IMessageService $messageService,
        protected IGroupService $groupService,
        protected IMessageValidator $validator,
    ) {}

    /**
     * Sorted (`sort`: name|size|date|uploader, `direction`; default newest first), a page of
     * file.files_window_page_size rows; `cursor` = the last row's `cursor` for the next page.
     * The first page also lists the extensions and uploaders for the filters.
     */
    public function index(Request $request, int $groupId): JsonResponse
    {
        $userId = $request->user()->id;
        abort_unless($this->groupService->checkUserIsMember($groupId, $userId), 404);

        $filters = $this->validator->validateApiGroupFiles($request);
        $cursor = $filters['cursor'] ?? null;
        $page = $this->messageService->getGroupFiles($groupId, $userId, $filters, $cursor);

        $response = [
            'files' => GroupFileResource::collection($page['files'])->resolve($request),
            'has_more' => $page['has_more'],
        ];

        if ($cursor === null) {
            $response += $this->messageService->getGroupFileFacets($groupId, $userId);
        }

        return response()->json($response);
    }
}
