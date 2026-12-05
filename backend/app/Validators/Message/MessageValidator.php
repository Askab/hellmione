<?php

namespace App\Validators\Message;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Message\IMessageValidator;
use Illuminate\Http\Request;

class MessageValidator implements IMessageValidator {

    public function __construct(
        protected IValidatorHelper $helper
    ){}

    public function validateGet(Request $request) : array {

        return [];
    }

    public function validateNew(Request $request) : array {

        return $this->helper->validate($request,[
            'message'              => 'nullable|string|max:2000',
            'group_id'             => 'required|integer|min:1',
            'reply_to_id'          => 'nullable|integer|min:1',

            'mentions'             => 'nullable|array|min:1',
            'mentions.*'           => 'required|integer|min:1',

            'files'                => 'nullable|array|min:1',
            'files.*'              => 'required|integer|min:1',
        ]);
    }

    public function validateUpdate(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1',
            'message'              => 'required|string|max:2000',
            'group_id'             => 'required|integer|min:1',
            'reply_to_id'          => 'nullable|integer|min:1',

            'mentions'             => 'nullable|array|min:1',
            'mentions.*'           => 'required|integer|min:1',

            'files'                => 'nullable|array|min:1',
            'files.*'              => 'required|integer|min:1',
        ]);
    }

    public function validateDelete(Request $request) : array {

        return $this->helper->validate($request,[
            'id'                => 'required|integer|min:1'
        ]);
    }

    public function validateSearch(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
            'query'              => 'nullable|string|max:100',
        ]);
    }

    public function validatePin(Request $request) : array {

        return $this->helper->validate($request, [
            'message_id'           => 'required|integer|min:1',
            'group_id'             => 'required|integer|min:1',
        ]);
    }

    public function validateDeleteAttachment(Request $request) : array {

        return $this->helper->validate($request, [
            'id'           => 'required|integer|min:1',
            'file_id'      => 'required|integer|min:1',
        ]);
    }

    public function validateScroll(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
            'last_message_id'    => 'required|integer|min:1',
        ]);
    }

    public function validateSeenNow(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
        ]);
    }

    public function validateTyping(Request $request) : array {

        return $this->helper->validate($request, [
            'group_id'           => 'required|integer|min:1',
        ]);
    }

    // ── /api validation (throws ValidationException) ─────────────────────────

    public const MAX_TEXT_LENGTH = 4000;

    /**
     * `html` from the editor (+ optional `reply_to_id` from the same group). The visible
     * text must not be empty and is limited to MAX_TEXT_LENGTH characters.
     */
    public function validateApiMessage(Request $request, int $groupId, bool $withReply = true) : array {

        $rules = [
            'html' => [
                'required', 'string', 'max:30000',
                function (string $attribute, mixed $value, \Closure $fail) {
                    $text = trim(html_entity_decode(strip_tags(str_ireplace(['<br>', '<br/>', '<br />'], ' ', (string) $value)), ENT_QUOTES | ENT_HTML5, 'UTF-8'));

                    // A message of only custom emoticons has no text but is not empty
                    if($text === '' && ! preg_match('/<img\b[^>]*custom-emoticon/i', (string) $value)){
                        $fail(__('validation.required', ['attribute' => 'message']));
                    } elseif(mb_strlen($text) > self::MAX_TEXT_LENGTH){
                        $fail(__('validation.max.string', ['attribute' => 'message', 'max' => self::MAX_TEXT_LENGTH]));
                    }
                },
            ],
        ];

        if($withReply){
            $rules['reply_to_id'] = [
                'nullable', 'integer',
                \Illuminate\Validation\Rule::exists('messages', 'id')->where('group_id', $groupId),
            ];
        }

        return $this->helper->validateOrFail($request, $rules);
    }

    public function validateApiPage(Request $request) : array {

        return $this->helper->validateOrFail($request, [
            'before' => ['nullable', 'integer', 'min:1'],
        ]);
    }
}
