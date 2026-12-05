<?php

namespace App\Validators\Helpers;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ValidatorHelper implements IValidatorHelper {

    public function validate(Request $request, array $rules) : array {
        
        $validator = Validator::make($request->all(),$rules);

        if($validator->fails()){
            return [
                'error' => true,
                'data'  => $validator->errors()->all()
            ];
        }

        return [
            'error' => false,
            'data'  => $validator->validated()
        ];
    }

    public function validateOrFail(Request $request, array $rules) : array {

        return Validator::make($request->all(), $rules)->validate();
    }
}
