<?php

namespace App\Validators\Interfaces\Common;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface ISettingsValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    public function validateSet(Request $request) : array;
}