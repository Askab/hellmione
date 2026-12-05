<?php

namespace App\Validators\File;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\File\IFileValidator;
use App\Services\Interfaces\Common\IConfigService;

use Illuminate\Http\Request;

class FileValidator implements IFileValidator {

    private array $mimes = [];

    public function __construct(
        protected IValidatorHelper $helper,
        protected IConfigService $config
    ){
        $this->mimes = $this->config->getConfigValue('file.accepted_mimes');
    }

    public function validateUpload(Request $request, $fileField = 'file', $customExts = []) : array {

        //$max_size = (int) ini_get('upload_max_filesize') * 1000;
        $max_size = $this->config->getConfigValue('file.max_file_size');
        $mimeExts = implode(',',
            (!empty($customExts) ? $customExts : array_keys($this->mimes))
        );

        $validated = $this->helper->validate($request,[
            $fileField => 'file|mimes:' . $mimeExts . '|max:' . $max_size,
            'path'     => 'nullable|string|max:255',
        ]);

        if($validated['error'] === true){

            return $validated;
        }

        $allFiles = $request->allFiles();
        $fileField = key($allFiles);

        if(! is_uploaded_file($allFiles[$fileField]->path())) {
            return [
                'error' => true,
                'data'  => ['It\'s not an uploaded file!']
            ];
        }

        // Notice how to grab MIME type.
        $mime_type = mime_content_type($request->file($fileField)->path());

        // If you want to allow certain files
        $allowed_file_types = [];

        if(!empty($customExts)){

            foreach($customExts as $ext){

                $allowed_file_types[] = $this->mimes[$ext];
            }

        } else {
            $allowed_file_types = array_values($this->mimes);
        }

        if (! in_array($mime_type, $allowed_file_types)) {

            return [
                'error' => true,
                'data'  => ['Mime type is not allowed!']
            ];
        }

        return $validated;
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'id'     => 'required|int|min:1',
        ]);
    }

    public function validateDelete(Request $request) : array {

        return $this->helper->validate($request,[
            'id'     => 'required|int|min:1',
        ]);
    }
    public function validateSearch(Request $request) : array {

        return $this->helper->validate($request,[
            'query'     => 'required|string|min:3',
        ]);
    }

    public function validatePreview(Request $request) : array {

        return $this->helper->validate($request,[
            'id'     => 'required|int|min:1',
        ]);
    }

    public function validateDownload(Request $request) : array {

        return $this->helper->validate($request,[
            'id'     => 'required|int|min:1',
        ]);
    }
}