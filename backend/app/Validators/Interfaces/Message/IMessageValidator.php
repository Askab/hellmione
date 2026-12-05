<?php

namespace App\Validators\Interfaces\Message;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IMessageValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    public function validatePin(Request $request) : array;

    public function validateDeleteAttachment(Request $request) : array;

    public function validateScroll(Request $request) : array;

    public function validateSeenNow(Request $request) : array;

    public function validateTyping(Request $request) : array;
}