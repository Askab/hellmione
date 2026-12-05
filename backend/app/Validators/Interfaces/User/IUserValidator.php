<?php

namespace App\Validators\Interfaces\User;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IUserValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    public function validatePasswordUpdate(Request $request) : array;

    public function validateSendFriendRequest(Request $request) : array;

    public function validateSendFriendRequestById(Request $request) : array;

    public function validateAcceptFriendRequest(Request $request) : array;

    public function validateDeclineFriendRequest(Request $request) : array;

    public function validateCancelFriendRequest(Request $request) : array;

    public function validateRemoveFriend(Request $request) : array;

    public function validateGetProfile(Request $request) : array;

    // /api validation: return validated data or throw ValidationException

    public function validateProfile(Request $request) : array;

    public function validatePasswordChange(Request $request) : array;

    public function validateImageUpload(Request $request) : array;
}
