<?php

namespace App\Validators\Interfaces\Emoji;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface ICustomEmojiValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;
}