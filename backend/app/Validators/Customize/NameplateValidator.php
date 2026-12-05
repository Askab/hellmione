<?php

namespace App\Validators\Customize;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Customize\INameplateValidator;
use Illuminate\Http\Request;

class NameplateValidator implements INameplateValidator
{
    public const MAX_SIZE_KB = 10240; // 10 MB

    public const EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp'];

    public function __construct(
        protected IValidatorHelper $helper
    ) {}

    public function validateUpload(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'image' => [
                'required',
                'file',
                'mimes:'.implode(',', self::EXTENSIONS),
                'max:'.self::MAX_SIZE_KB,
            ],
        ]);
    }
}
