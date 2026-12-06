<?php

namespace App\Validators\User;

use App\Enums\UserStatusesEnum;
use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\User\IFriendValidator;
use Illuminate\Http\Request;

class FriendValidator implements IFriendValidator
{
    public function __construct(
        protected IValidatorHelper $helper
    ) {}

    public function validateApiRequest(Request $request): array
    {
        return $this->helper->validateOrFail($request, [
            'email' => ['required', 'string', 'email', 'max:255'],
        ]);
    }

    public function validateApiStatus(Request $request): array
    {
        $choosable = array_map(fn ($status) => $status->value, array_filter(
            UserStatusesEnum::cases(),
            // "Offline" is not chosen, it happens
            fn ($status) => $status !== UserStatusesEnum::OFFLINE
        ));

        return $this->helper->validateOrFail($request, [
            'status_id' => ['sometimes', 'integer', 'in:'.implode(',', $choosable)],
            // The personal message ("quick message"), plain text
            'status_text' => ['sometimes', 'nullable', 'string', 'max:300'],
        ]);
    }

    public function validateApiPresence(Request $request): array
    {
        return $this->helper->validateOrFail($request, [
            'tab_id' => ['required', 'string', 'max:64', 'regex:/^[A-Za-z0-9-]+$/'],
        ]);
    }
}
