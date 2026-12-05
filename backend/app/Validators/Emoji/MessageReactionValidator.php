<?php

namespace App\Validators\Emoji;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Emoji\IMessageReactionValidator;

use Illuminate\Http\Request;

class MessageReactionValidator implements IMessageReactionValidator {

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

    public function validateToggle(Request $request) : array {

        return $this->helper->validate($request,[
            'message_id'        => 'required|integer|min:1',
            'group_id'           => 'required|integer|min:1',
            'emoji'          => 'required|string|max:10',
        ]);
    }

    public function validateGetReactions(Request $request) : array {

        return $this->helper->validate($request, [
            'message_id'           => 'required|integer|min:1',
        ]);
    }
}