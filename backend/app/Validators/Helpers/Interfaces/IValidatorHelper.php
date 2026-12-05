<?php

namespace App\Validators\Helpers\Interfaces;

use Illuminate\Http\Request;

interface IValidatorHelper {

    public function validate(Request $request, array $rules) : array;
}
