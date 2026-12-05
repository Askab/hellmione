<?php

namespace App\Validators\Emoji;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Emoji\ICustomEmojiValidator;

use Illuminate\Http\Request;

class CustomEmojiValidator implements ICustomEmojiValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateGet(Request $request) : array {

        return [];
    }

    public function validateNew(Request $request) : array {

        return $this->helper->validate($request,[
            'name'              => 'required|string|max:100',
			'file_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1',
            'name'              => 'required|string|max:100',
            'file_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateDelete(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1'
        ]);
    }

    public function validateSearch(Request $request) : array {

        return $this->helper->validate($request, [
            'query'              => 'nullable|string|max:100',
        ]);
    }

    public const IMAGE_RULES = ['required', 'file', 'mimes:png,jpg,jpeg,gif,webp', 'max:5120'];

    /**
     * New emoticon from the SPA: `name` (used as :name: in chat) + `image`.
     */
    public function validateApiNew(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'name'  => ['required', 'string', 'max:50', 'regex:/^[A-Za-z0-9_-]+$/', 'unique:custom_emojis,name'],
            'image' => self::IMAGE_RULES,
        ]);
    }

    public function validateApiImage(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'image' => self::IMAGE_RULES,
        ]);
    }
}
