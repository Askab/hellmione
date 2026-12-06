<?php

namespace App\Validators\Interfaces\User;

use Illuminate\Http\Request;

interface IFriendValidator
{
    /** `email` of the user to add */
    public function validateApiRequest(Request $request): array;

    /** `status_id` (1–6) and/or `status_text` (the personal message) */
    public function validateApiStatus(Request $request): array;

    /** `tab_id` of a presence heartbeat / goodbye */
    public function validateApiPresence(Request $request): array;
}
