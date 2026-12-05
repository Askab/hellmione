<?php

namespace App\Validators\Interfaces\Customize;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IProfilePictureBorderValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;
}