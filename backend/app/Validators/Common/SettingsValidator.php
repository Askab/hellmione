<?php

namespace App\Validators\Common;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Common\ISettingsValidator;

use Illuminate\Http\Request;

class SettingsValidator implements ISettingsValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateGet(Request $request) : array {

        return [];
    }

    public function validateNew(Request $request) : array {

        return $this->helper->validate($request,[
            'name'              => 'required|string|max:100',
			
        ]);
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1',
            'name'              => 'required|string|max:100',
			
        ]);
    }

    public function validateDelete(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1'
        ]);
    }

    public function validateSearch(Request $request) : array {

        return $this->helper->validate($request, [
            'query'              => 'nullable|string|max:100',
        ]);
    }

    public function validateSet(Request $request) : array {

        return $this->helper->validate($request,[
            'key'                => 'required|string|max:100',
            'value'             => 'required|integer|max:10000',
        ]);
    }
}