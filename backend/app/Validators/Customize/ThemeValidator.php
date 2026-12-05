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

    public const ANIMATIONS = ['', 'theme-flow', 'theme-aurora', 'theme-glitch'];

    /**
     * Validates a theme sent by the SPA (`name` + `data` object). Colors must be
     * hex values, because they end up in CSS custom properties.
     */
    public function validateApiTheme(Request $request) : array {

        $hex = 'regex:/^#[0-9a-fA-F]{6}$/';

        $rules = [
            'name'                              => ['required', 'string', 'max:100'],
            'data'                              => ['required', 'array'],
            'data.body'                         => ['required', 'array'],
            'data.body.animationClass'          => ['nullable', 'string', \Illuminate\Validation\Rule::in(self::ANIMATIONS)],
            'data.body.gradient.colors'         => ['required', 'array', 'min:1', 'max:8'],
            'data.body.gradient.colors.*'       => ['required', 'string', $hex],
            'data.body.gradient.angle'          => ['required', 'integer', 'between:0,360'],
            'data.opacity-window'               => ['nullable', 'numeric', 'between:0,1'],
        ];

        foreach(self::COLOR_KEYS as $key){
            $rules['data.' . $key] = ['required', 'string', $hex];
        }

        return $this->helper->validateOrFail($request, $rules);
    }

    public const COLOR_KEYS = [
        'accent-color',
        'bg-main-window',
        'bg-main-message-container',
        'group-name-color',
        'group-title-color',
        'my-message-color',
        'other-message-color',
        'title-brackets-color',
    ];
}
