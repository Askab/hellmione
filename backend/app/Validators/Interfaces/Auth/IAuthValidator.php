<?php

namespace App\Validators\Interfaces\Auth;

use Illuminate\Http\Request;

interface IAuthValidator {

    public function validateAuth(Request $request) : array;

    public function validateForgotPassword(Request $request) : array;

    public function validateResetPassword(Request $request) : array;

    public function validateRegister(Request $request) : array;
}