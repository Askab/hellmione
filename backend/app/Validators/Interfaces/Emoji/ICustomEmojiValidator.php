<?php

namespace App\Validators\Interfaces\Emoji;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface ICustomEmojiValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    /** /api: returns validated data or throws ValidationException */
    public function validateApiNew(Request $request) : array;

    /** /api: returns validated data or throws ValidationException */
    public function validateApiImage(Request $request) : array;
}
