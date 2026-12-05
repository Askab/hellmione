<?php

namespace App\Validators\Interfaces\Emoji;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IGifValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    public function validateFavorite(Request $request) : array;
}