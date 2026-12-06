<?php

namespace App\Validators\Interfaces\File;

use Illuminate\Http\Request;

interface IFileValidator
{
    public function validateUpload(Request $request, $fileField = 'file', $customExts = []): array;

    public function validateUpdate(Request $request): array;

    public function validateDelete(Request $request): array;

    public function validateSearch(Request $request): array;

    public function validatePreview(Request $request): array;

    public function validateDownload(Request $request): array;

    /**
     * A chat attachment (`file`): allowed extension, size limit, and content that matches it
     * (an image must be an image, a text/code file must be text). Returns the validated data
     * plus `mime` (detected from the content).
     */
    public function validateApiAttachment(Request $request): array;
}
