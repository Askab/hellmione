<?php

namespace App\Http\Controllers\Api\File;

use App\Enums\FileKindEnum;
use App\Http\Controllers\Controller;
use App\Http\Resources\AttachmentResource;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File as FileFacade;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\HeaderUtils;

class FileController extends Controller
{
    public function __construct(
        protected IFileService $service
    ) {}

    /**
     * Serves a stored file (avatars, covers, nameplates, emoticons, chat attachments…).
     * Attachments only to members of the conversation (see IFileService::canView).
     * Supports Range requests (text previews fetch only the beginning). `?download=1` saves it.
     */
    public function show(Request $request, int $id): BinaryFileResponse
    {
        $file = $this->service->getById($id);

        abort_if($file === null || ! $this->service->canView($file, $request->user()->id), 404);

        $path = $this->service->getFullFilePathForReading($file);

        abort_unless(FileFacade::exists($path), 404);

        $kind = FileKindEnum::fromExtension($file->ext);
        $inline = $kind->opensInline((string) $file->ext) && ! $request->boolean('download');
        $disposition = HeaderUtils::makeDisposition(
            $inline ? HeaderUtils::DISPOSITION_INLINE : HeaderUtils::DISPOSITION_ATTACHMENT,
            AttachmentResource::displayName($file),
            // ASCII fallback for old clients
            preg_replace('/[^\x20-\x7E]|[%\/\\\\"]/', '_', AttachmentResource::displayName($file)) ?: 'file'
        );

        $headers = [
            'Cache-Control' => 'private, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
            // Even if a file is opened directly, nothing in it may run on our origin
            'Content-Security-Policy' => "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
            'Content-Disposition' => $disposition,
        ];

        // Text and source code (incl. .html, .svg as text) are never interpreted by the browser
        if ($kind === FileKindEnum::TEXT) {
            $headers['Content-Type'] = 'text/plain; charset=utf-8';
        }

        return response()->file($path, $headers);
    }
}
