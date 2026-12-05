<?php

namespace App\Validators\Interfaces\Customize;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IThemeValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    public function validateSetActive(Request $request) : array;
}