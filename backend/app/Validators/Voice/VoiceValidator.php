<?php

namespace App\Validators\Voice;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Voice\IVoiceValidator;

use Illuminate\Http\Request;

class VoiceValidator implements IVoiceValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateJoin(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id' => 'required|integer|min:1',
            //'user_id'  => 'required|integer|min:1',
        ]);
    }

    public function validateLeave(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id' => 'required|integer|min:1',
            'user_id'  => 'required|integer|min:1',
        ]);
    }
}