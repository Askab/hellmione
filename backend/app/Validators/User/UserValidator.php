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
}