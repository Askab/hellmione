<?php

namespace App\Validators\Customize;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Customize\IThemeValidator;

use Illuminate\Http\Request;

class ThemeValidator implements IThemeValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateGet(Request $request) : array {

        return [];
    }

    public function validateNew(Request $request) : array {

        return $this->helper->validate($request,[
            'name'              => 'required|string|max:100',
            'data'              => 'required|json',
        ]);
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1',
            'name'              => 'required|string|max:100',
            'data'              => 'required|json',
        ]);
    }

    public function validateSetActive(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1'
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
}