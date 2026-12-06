<?php

namespace App\Validators\Interfaces\Message;

use App\Validators\Interfaces\Common\ICommonValidator;
use Illuminate\Http\Request;

interface IMessageValidator extends ICommonValidator
{
    public function validateSearch(Request $request): array;

    public function validatePin(Request $request): array;

    public function validateDeleteAttachment(Request $request): array;

    public function validateScroll(Request $request): array;

    public function validateSeenNow(Request $request): array;

    public function validateTyping(Request $request): array;

    // /api validation: return validated data or throw ValidationException

    /** `html` from the editor (+ optional `reply_to_id` from the same group) */
    public function validateApiMessage(Request $request, int $groupId, bool $withReply = true): array;

    /** Search, filters and sorting of a group's file list (q, ext[], uploader_id, from, to, sort, direction, cursor) */
    public function validateApiGroupFiles(Request $request): array;

    /** Message search: q, from, has[], before/after/during (Y-m-d), sort, cursor */
    public function validateApiSearch(Request $request): array;

    /** `before` (older), `after` (newer) or `around` (a jump) message id for paging */
    public function validateApiPage(Request $request): array;
}
