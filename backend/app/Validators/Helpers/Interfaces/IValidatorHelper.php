<?php

namespace App\Validators\Helpers\Interfaces;

use Illuminate\Http\Request;

interface IValidatorHelper {

    public function validate(Request $request, array $rules) : array;

    /**
     * Validates for the /api endpoints: returns the validated data, or throws a
     * ValidationException (422, Laravel's default `{ message, errors }` format).
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function validateOrFail(Request $request, array $rules) : array;
}
