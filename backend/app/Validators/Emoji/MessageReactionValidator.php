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

    /**
     * A unicode emoji (incl. ZWJ sequences, skin tones, flags, keycaps) or an existing
     * custom emoticon as ":name:".
     */
    public const UNICODE_EMOJI = '/^(?=.*(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\x{20E3}))[\p{Extended_Pictographic}\p{Regional_Indicator}\x{1F3FB}-\x{1F3FF}\x{200D}\x{FE0F}\x{20E3}\x{E0020}-\x{E007F}#*0-9]{1,32}$/u';

    public function validateApiReaction(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'emoji' => [
                'required', 'string', 'max:64',
                function (string $attribute, mixed $value, \Closure $fail) {
                    $value = (string) $value;

                    if (preg_match('/^:([A-Za-z0-9_-]{1,50}):$/', $value, $match)) {
                        if (! \App\Models\CustomEmoji::where('name', $match[1])->exists()) {
                            $fail(__('validation.exists', ['attribute' => $attribute]));
                        }

                        return;
                    }

                    if (! preg_match(self::UNICODE_EMOJI, $value)) {
                        $fail(__('validation.regex', ['attribute' => $attribute]));
                    }
                },
            ],
        ]);
    }
}
