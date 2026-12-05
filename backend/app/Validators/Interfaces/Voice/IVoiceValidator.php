<?php

namespace App\Validators\Interfaces\Voice;

use Illuminate\Http\Request;

interface IVoiceValidator {

    public function validateJoin(Request $request) : array;

    public function validateLeave(Request $request) : array;
}