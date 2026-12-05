<?php

namespace App\Validators\Message;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Message\IGroupValidator;

use Illuminate\Http\Request;

class GroupValidator implements IGroupValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateGetOrCreateConversation(Request $request) : array {

        return $this->helper->validate($request,[
            'member_id'         => 'required|array|min:1',
            'member_id.*'       => 'required|integer|min:1',
        ]);
    }

    public function validateGet(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'                => 'required|integer|min:1',
        ]);
    }

    public function validateNew(Request $request) : array {

        return $this->helper->validate($request,[
            'group_name'              => 'required|string|max:200',
            'group_title'             => 'nullable|string|max:200',
            'group_description'       => 'nullable|string|max:1000',
            'profile_picture_id'      => 'nullable|integer|min:0',
            //'profile_picture_border_id' => 'nullable|integer|min:0',

            'member_id'         => 'nullable|array|min:1',
            'member_id.*'       => 'nullable|integer|min:1',
        ]);
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                        => 'required|integer|min:1',
            'group_name'                => 'required|string|max:200',
            'group_title'               => 'nullable|string|max:200',
            'group_description'         => 'nullable|string|max:1000',
            'profile_picture_id'        => 'nullable|integer|min:0',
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

    public function validateGetPinnedMessages(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateGetGroupMembers(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateGetMembersWhoCanJoin(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateAddMembers(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
            'user_ids'          => 'required|array|min:1',
            'user_ids.*'        => 'required|integer|min:1',
        ]);
    }

    public function validateRemoveMembers(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
            'user_ids'          => 'required|array|min:1',
            'user_ids.*'        => 'required|integer|min:1',
        ]);
    }

    public function validateLeave(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
        ]);
    }

    public function validateDeleteMessages(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
        ]);
    }

    public function validateGetFiles(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
        ]);
    }

    public function validatePinToSidebar(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
            'pin'               => 'required|boolean',
        ]);
    }

    public function validateMute(Request $request) : array {

        return $this->helper->validate($request,[
            'group_id'          => 'required|integer|min:1',
            'interval'              => 'required|integer|min:0', //Minutes
        ]);
    }
}