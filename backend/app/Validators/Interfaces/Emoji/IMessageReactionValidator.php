<?php

namespace App\Validators\Interfaces\Emoji;

use App\Validators\Interfaces\Common\ICommonValidator;

use Illuminate\Http\Request;

interface IMessageReactionValidator extends ICommonValidator {

    public function validateSearch(Request $request) : array;

    public function validateToggle(Request $request) : array;

    public function validateGetReactions(Request $request) : array;

    /** /api: `emoji` – a unicode emoji or an existing custom emoticon as ":name:" */
    public function validateApiReaction(Request $request) : array;
}
