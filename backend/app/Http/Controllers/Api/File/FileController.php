<?php

namespace App\Http\Controllers\Api\File;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Support\Facades\File as FileFacade;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class FileController extends Controller
{
    public function __construct(
        protected IFileService $service
    ) {}

    /**
     * Serves a stored file (avatars, covers, nameplates, emoticons…) to logged-in users.
     */
    public function show(int $id): BinaryFileResponse
    {
        $file = $this->service->getById($id);

        abort_if($file === null, 404);

        $path = $this->service->getFullFilePathForReading($file);

        abort_unless(FileFacade::exists($path), 404);

        return response()->file($path, [
            'Cache-Control' => 'private, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
