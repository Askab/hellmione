<?php

namespace App\Validators\Interfaces\Customize;

use Illuminate\Http\Request;

interface INameplateValidator {

    /**
     * Validates the nameplate image upload (`image` field).
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function validateUpload(Request $request) : array;
}
