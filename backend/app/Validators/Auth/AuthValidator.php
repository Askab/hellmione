<?php

namespace App\Validators\Auth;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Auth\IAuthValidator;

use Illuminate\Http\Request;

class AuthValidator implements IAuthValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateAuth(Request $request) : array {

        return $this->helper->validate($request,[
            'email'              => 'required|string|email|max:150',
            'password'           => 'required|string|max:150',
            'remember_me'        => 'nullable|boolean',
        ]);
    }

    public function validateForgotPassword(Request $request) : array {

        return $this->helper->validate($request,[
            'email'              => 'required|string|email|max:150',
        ]);
    }

    public function validateResetPassword(Request $request) : array {

        return $this->helper->validate($request,[
            'email'              => 'required|string|email|max:150',
            'token'              => 'required|string|max:150',
            'password'           => 'required|string|max:150',
            'password_confirm'   => 'required|string|max:150',
        ]);
    }

    public function validateRegister(Request $request) : array {

        return $this->helper->validate($request,[
            'name'               => 'required|string|max:150',
            'email'              => 'required|string|email|max:150',
            'password'           => 'required|string|max:150',
            'password_confirm'   => 'required|string|max:150',
        ]);
    }
}