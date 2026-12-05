<?php

namespace App\Validators\Voice;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Voice\IVoiceValidator;
use Illuminate\Http\Request;

class VoiceValidator implements IVoiceValidator
{
    public function __construct(
        protected IValidatorHelper $helper
    ) {}

    public function validateJoin(Request $request): array
    {

        return $this->helper->validate($request, [
            'group_id' => 'required|integer|min:1',
            // 'user_id'  => 'required|integer|min:1',
        ]);
    }

    public function validateLeave(Request $request): array
    {

        return $this->helper->validate($request, [
            'group_id' => 'required|integer|min:1',
            'user_id' => 'required|integer|min:1',
        ]);
    }

    // ── /api validation (throws ValidationException) ─────────────────────────

    /**
     * Optional media flags of a call participant.
     */
    public function validateApiMedia(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'muted' => ['sometimes', 'boolean'],
            'deafened' => ['sometimes', 'boolean'],
            'camera' => ['sometimes', 'boolean'],
            'screen' => ['sometimes', 'boolean'],
        ]);
    }

    /**
     * A WebRTC signal to one participant: an SDP (offer/answer) or an ICE candidate.
     */
    public function validateApiSignal(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'to' => ['required', 'integer', 'min:1'],
            'type' => ['required', 'string', 'in:offer,answer,candidate,watch,unwatch'],
            'sdp' => ['required_if:type,offer,answer', 'nullable', 'string', 'max:'.config('webrtc.max_sdp_bytes')],
            // {streamId: 'camera'|'screen'} – stream ids are the browser's (UUID-like) MediaStream ids
            'streams' => ['nullable', 'array', 'max:8', function (string $attribute, mixed $value, \Closure $fail) {
                foreach (array_keys((array) $value) as $key) {
                    if (strlen((string) $key) > 100) {
                        $fail('The stream ids are invalid.');
                    }
                }
            }],
            'streams.*' => ['string', 'in:camera,screen'],
            'candidate' => ['required_if:type,candidate', 'nullable', 'array'],
            'candidate.candidate' => ['present_with:candidate', 'nullable', 'string', 'max:2000'],
            'candidate.sdpMid' => ['nullable', 'string', 'max:64'],
            'candidate.sdpMLineIndex' => ['nullable', 'integer', 'min:0', 'max:64'],
            'candidate.usernameFragment' => ['nullable', 'string', 'max:256'],
        ]);
    }
}
