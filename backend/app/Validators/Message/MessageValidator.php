<?php

namespace App\Validators\Message;

use App\Enums\GroupFileSortEnum;
use App\Services\Message\GroupFileCursor;
use App\Validators\Emoji\GifPayload;
use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Message\IMessageValidator;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class MessageValidator implements IMessageValidator
{
    public function __construct(
        protected IValidatorHelper $helper
    ) {}

    public function validateGet(Request $request): array
    {

        return [];
    }

    public function validateNew(Request $request): array
    {

        return $this->helper->validate($request, [
            'message' => 'nullable|string|max:2000',
            'group_id' => 'required|integer|min:1',
            'reply_to_id' => 'nullable|integer|min:1',

            'mentions' => 'nullable|array|min:1',
            'mentions.*' => 'required|integer|min:1',

            'files' => 'nullable|array|min:1',
            'files.*' => 'required|integer|min:1',
        ]);
    }

    public function validateUpdate(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|integer|min:1',
            'message' => 'required|string|max:2000',
            'group_id' => 'required|integer|min:1',
            'reply_to_id' => 'nullable|integer|min:1',

            'mentions' => 'nullable|array|min:1',
            'mentions.*' => 'required|integer|min:1',

            'files' => 'nullable|array|min:1',
            'files.*' => 'required|integer|min:1',
        ]);
    }

    public function validateDelete(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|integer|min:1',
        ]);
    }

    public function validateSearch(Request $request): array
    {

        return $this->helper->validate($request, [
            'group_id' => 'required|integer|min:1',
            'query' => 'nullable|string|max:100',
        ]);
    }

    public function validatePin(Request $request): array
    {

        return $this->helper->validate($request, [
            'message_id' => 'required|integer|min:1',
            'group_id' => 'required|integer|min:1',
        ]);
    }

    public function validateDeleteAttachment(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|integer|min:1',
            'file_id' => 'required|integer|min:1',
        ]);
    }

    public function validateScroll(Request $request): array
    {

        return $this->helper->validate($request, [
            'group_id' => 'required|integer|min:1',
            'last_message_id' => 'required|integer|min:1',
        ]);
    }

    public function validateSeenNow(Request $request): array
    {

        return $this->helper->validate($request, [
            'group_id' => 'required|integer|min:1',
        ]);
    }

    public function validateTyping(Request $request): array
    {

        return $this->helper->validate($request, [
            'group_id' => 'required|integer|min:1',
        ]);
    }

    // ── /api validation (throws ValidationException) ─────────────────────────

    public const MAX_TEXT_LENGTH = 4000;

    /**
     * `html` from the editor (+ optional `reply_to_id` from the same group). The visible
     * text must not be empty and is limited to MAX_TEXT_LENGTH characters.
     */
    public function validateApiMessage(Request $request, int $groupId, bool $withReply = true, bool $withFiles = false): array
    {

        // With attachments the text may be empty
        // With attachments or a GIF the text may be empty
        $hasFiles = $withFiles && (! empty($request->input('file_ids')) || ! empty($request->input('gif')));

        $rules = [
            'html' => [
                $hasFiles ? 'nullable' : 'required', 'string', 'max:30000',
                function (string $attribute, mixed $value, \Closure $fail) use ($hasFiles) {
                    $text = trim(html_entity_decode(strip_tags(str_ireplace(['<br>', '<br/>', '<br />'], ' ', (string) $value)), ENT_QUOTES | ENT_HTML5, 'UTF-8'));

                    // A message of only custom emoticons has no text but is not empty
                    if ($text === '' && ! $hasFiles && ! preg_match('/<img\b[^>]*custom-emoticon/i', (string) $value)) {
                        $fail(__('validation.required', ['attribute' => 'message']));
                    } elseif (mb_strlen($text) > self::MAX_TEXT_LENGTH) {
                        $fail(__('validation.max.string', ['attribute' => 'message', 'max' => self::MAX_TEXT_LENGTH]));
                    }
                },
            ],
        ];

        if ($withFiles) {
            // A GIF from the picker (Klipy CDN only, see GifPayload)
            $rules['gif'] = ['nullable', 'array'];
            $rules += GifPayload::rules('gif.', required: false);

            // Own, uploaded as attachment, not sent yet
            $rules['file_ids'] = ['nullable', 'array', 'max:'.(int) config('file.max_attachments')];
            $rules['file_ids.*'] = [
                'integer', 'distinct',
                Rule::exists('files', 'id')
                    ->where('uploader_id', $request->user()?->id)
                    ->where('is_attachment', true),
                Rule::unique('messages_files_connections', 'file_id'),
            ];
        }

        if ($withReply) {
            $rules['reply_to_id'] = [
                'nullable', 'integer',
                Rule::exists('messages', 'id')->where('group_id', $groupId),
            ];
        }

        return $this->helper->validateOrFail($request, $rules);
    }

    public function validateApiPage(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'before' => ['nullable', 'integer', 'min:1', 'prohibits:after,around'],
            'after' => ['nullable', 'integer', 'min:0', 'prohibits:around'],
            'around' => ['nullable', 'integer', 'min:1'],
        ]);
    }

    public function validateApiSearch(Request $request): array
    {

        $data = $this->helper->validateOrFail($request, [
            'q' => ['nullable', 'string', 'max:200'],
            'from' => ['nullable', 'integer', 'min:1'],
            'has' => ['nullable', 'array', 'max:5'],
            'has.*' => ['string', 'distinct', 'in:image,video,file,link,gif'],
            'before' => ['nullable', 'date_format:Y-m-d'],
            'after' => ['nullable', 'date_format:Y-m-d'],
            'during' => ['nullable', 'date_format:Y-m-d'],
            'sort' => ['nullable', 'in:newest,oldest'],
            'cursor' => ['nullable', 'integer', 'min:1'],
        ]);

        // A search needs something to look for
        if (trim((string) ($data['q'] ?? '')) === '' && empty($data['from']) && empty($data['has'])
            && empty($data['before']) && empty($data['after']) && empty($data['during'])) {
            throw ValidationException::withMessages(['q' => __('validation.required', ['attribute' => 'search'])]);
        }

        return $data;
    }

    public function validateApiGroupFiles(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'q' => ['nullable', 'string', 'max:100'],
            'ext' => ['nullable', 'array', 'max:30'],
            'ext.*' => ['string', 'alpha_num', 'max:10'],
            'uploader_id' => ['nullable', 'integer', 'min:1'],
            'kind' => ['nullable', 'in:image,video,audio,text'],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'sort' => ['nullable', Rule::enum(GroupFileSortEnum::class)],
            'direction' => ['nullable', 'in:asc,desc'],
            'cursor' => ['nullable', 'string', 'max:500', function (string $attribute, mixed $value, \Closure $fail) {
                if (GroupFileCursor::decode((string) $value) === null) {
                    $fail(__('validation.invalid'));
                }
            }],
        ]);
    }
}
