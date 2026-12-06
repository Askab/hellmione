<?php

namespace App\Validators\File;

use App\Services\Interfaces\Common\IConfigService;
use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\File\IFileValidator;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

class FileValidator implements IFileValidator
{
    private array $mimes = [];

    public function __construct(
        protected IValidatorHelper $helper,
        protected IConfigService $config
    ) {
        $this->mimes = $this->config->getConfigValue('file.accepted_mimes');
    }

    public function validateUpload(Request $request, $fileField = 'file', $customExts = []): array
    {

        // $max_size = (int) ini_get('upload_max_filesize') * 1000;
        $max_size = $this->config->getConfigValue('file.max_file_size');
        $mimeExts = implode(',',
            (! empty($customExts) ? $customExts : array_keys($this->mimes))
        );

        $validated = $this->helper->validate($request, [
            $fileField => 'file|mimes:'.$mimeExts.'|max:'.$max_size,
            'path' => 'nullable|string|max:255',
        ]);

        if ($validated['error'] === true) {

            return $validated;
        }

        $allFiles = $request->allFiles();
        $fileField = key($allFiles);

        if (! is_uploaded_file($allFiles[$fileField]->path())) {
            return [
                'error' => true,
                'data' => ['It\'s not an uploaded file!'],
            ];
        }

        // Notice how to grab MIME type.
        $mime_type = mime_content_type($request->file($fileField)->path());

        // If you want to allow certain files
        $allowed_file_types = [];

        if (! empty($customExts)) {

            foreach ($customExts as $ext) {

                $allowed_file_types[] = $this->mimes[$ext];
            }

        } else {
            $allowed_file_types = array_values($this->mimes);
        }

        if (! in_array($mime_type, $allowed_file_types)) {

            return [
                'error' => true,
                'data' => ['Mime type is not allowed!'],
            ];
        }

        return $validated;
    }

    public function validateUpdate(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|int|min:1',
        ]);
    }

    public function validateDelete(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|int|min:1',
        ]);
    }

    public function validateSearch(Request $request): array
    {

        return $this->helper->validate($request, [
            'query' => 'required|string|min:3',
        ]);
    }

    public function validatePreview(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|int|min:1',
        ]);
    }

    public function validateDownload(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|int|min:1',
        ]);
    }

    // Content types a text/code file may be detected as (finfo is not exact for source code)
    private const TEXT_MIMES = [
        'application/json', 'application/xml', 'application/javascript', 'application/x-javascript',
        'application/x-sh', 'application/x-httpd-php', 'application/sql', 'inode/x-empty', 'application/x-empty',
        'image/svg+xml',
    ];

    public function validateApiAttachment(Request $request): array
    {

        $textExtensions = (array) $this->config->getConfigValue('file.text_extensions');
        $allowed = array_merge(array_keys($this->mimes), $textExtensions);
        $maxKb = (int) floor($this->config->getConfigValue('file.max_file_size') / 1024);

        $data = $this->helper->validateOrFail($request, [
            'file' => [
                'bail', 'required', 'file', 'max:'.$maxKb,
                function (string $attribute, mixed $value, \Closure $fail) use ($allowed, $textExtensions) {
                    $extension = strtolower($value->getClientOriginalExtension());
                    $mime = self::detectMime($value);

                    if (! in_array($extension, $allowed, true)) {
                        $fail(__('validation.mimes', ['attribute' => 'file', 'values' => implode(', ', $allowed)]));

                        return;
                    }

                    // The content must match the extension where the browser would trust it
                    $isText = str_starts_with($mime, 'text/') || in_array($mime, self::TEXT_MIMES, true);
                    if (in_array($extension, $textExtensions, true) && ! $isText) {
                        $fail(__('validation.mimes', ['attribute' => 'file', 'values' => $extension]));
                    } elseif (in_array($extension, ['png', 'jpg', 'jpeg', 'gif', 'webp'], true) && ! str_starts_with($mime, 'image/')) {
                        $fail(__('validation.image', ['attribute' => 'file']));
                    }
                },
            ],
        ]);

        $data['mime'] = self::detectMime($request->file('file'));

        return $data;
    }

    /**
     * The MIME type from the file's content (not from its name or the browser's claim).
     */
    private static function detectMime(UploadedFile $file): string
    {

        $path = $file->getRealPath();

        return ($path ? (new \finfo(FILEINFO_MIME_TYPE))->file($path) : null) ?: 'application/octet-stream';
    }
}
