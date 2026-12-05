<?php

namespace App\Validators\Interfaces\Message;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IGroupValidator extends ICommonValidator {

    public function validateGetOrCreateConversation(Request $request) : array;

    public function validateSearch(Request $request) : array;

    public function validateGetPinnedMessages(Request $request) : array;

    public function validateGetGroupMembers(Request $request) : array;

    public function validateGetMembersWhoCanJoin(Request $request) : array;

    public function validateAddMembers(Request $request) : array;

    public function validateRemoveMembers(Request $request) : array;

    public function validateLeave(Request $request) : array;

    public function validateDeleteMessages(Request $request) : array;

    public function validateGetFiles(Request $request) : array;

    public function validatePinToSidebar(Request $request) : array;

    public function validateMute(Request $request) : array;
}