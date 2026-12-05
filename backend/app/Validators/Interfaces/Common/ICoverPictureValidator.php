<?php

namespace App\Validators\Interfaces\Common;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface ICoverPictureValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;
}