<?php

namespace App\Validators\User;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\User\IUserValidator;

use Illuminate\Http\Request;

class UserValidator implements IUserValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateGet(Request $request) : array {

        return [];
    }

    public function validateNew(Request $request) : array {

        return $this->helper->validate($request,[
            'name'              => 'required|string|max:500',
            'title'             => 'nullable|string|max:100',
            'profile_picture_id' => 'nullable|integer|min:1',
            'profile_picture_border_id' => 'nullable|integer|min:0',
            'cover_picture_id' => 'nullable|integer|min:1',
        ]);
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'name'              => 'required|string|max:500',
            'title'             => 'nullable|string|max:100',
            'profile_picture_id' => 'nullable|integer|min:1',
            'profile_picture_border_id' => 'nullable|integer|min:0',
            'cover_picture_id' => 'nullable|integer|min:0',
            'status_text'       => 'nullable|string|max:300',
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

    public function validatePasswordUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'current_password'      => 'required|string|min:8',
            'new_password'              => 'required|string|min:8',
            'new_password_confirmation' => 'required|string|min:8',
        ]);
    }

    public function validateSendFriendRequest(Request $request) : array {

        return $this->helper->validate($request,[
            'email'           => 'required|string|email|max:150',
        ]);
    }

    public function validateSendFriendRequestById(Request $request) : array {

        return $this->helper->validate($request,[
            'user_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateAcceptFriendRequest(Request $request) : array {

        return $this->helper->validate($request,[
            'user_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateDeclineFriendRequest(Request $request) : array {

        return $this->helper->validate($request,[
            'user_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateCancelFriendRequest(Request $request) : array {

        return $this->helper->validate($request,[
            'user_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateRemoveFriend(Request $request) : array {

        return $this->helper->validate($request,[
            'user_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateGetProfile(Request $request) : array {

        return $this->helper->validate($request,[
            'user_id'           => 'required|integer|min:1',
        ]);
    }

    // ── /api validation (throws ValidationException) ─────────────────────────

    public function validateProfile(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'name' => [
                'required', 'string', 'max:500',
                // The formatted (HTML) name must still contain visible text
                function (string $attribute, mixed $value, \Closure $fail) {
                    $text = trim(html_entity_decode(strip_tags((string) $value), ENT_QUOTES | ENT_HTML5, 'UTF-8'));

                    if($text === ''){
                        $fail(__('validation.required', ['attribute' => $attribute]));
                    } elseif(mb_strlen($text) > 100){
                        $fail(__('validation.max.string', ['attribute' => $attribute, 'max' => 100]));
                    }
                },
            ],
            'title'                     => ['nullable', 'string', 'max:100'],
            'status_text'               => ['nullable', 'string', 'max:300'],
            'profile_picture_border_id' => [
                'nullable', 'integer', 'min:0',
                \Illuminate\Validation\Rule::when(
                    fn ($input) => (int) ($input['profile_picture_border_id'] ?? 0) > 0,
                    ['exists:profile_picture_borders,id']
                ),
            ],
        ]);
    }

    public function validatePasswordChange(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'current_password' => ['required', 'string', 'max:150'],
            'password'         => ['required', 'string', 'max:150', 'confirmed', \Illuminate\Validation\Rules\Password::defaults()],
        ]);
    }

    public function validateImageUpload(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'image' => ['required', 'file', 'mimes:png,jpg,jpeg,gif,webp', 'max:10240'],
        ]);
    }
}
