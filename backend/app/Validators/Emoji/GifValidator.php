<?php

namespace App\Validators\Emoji;

use App\Validators\Helpers\Interfaces\IValidatorHelper;
use App\Validators\Interfaces\Emoji\IGifValidator;
use Illuminate\Http\Request;

class GifValidator implements IGifValidator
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
            'name' => 'required|string|max:100',

        ]);
    }

    public function validateUpdate(Request $request): array
    {

        return $this->helper->validate($request, [
            'id' => 'required|integer|min:1',
            'name' => 'required|string|max:100',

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
            'query' => 'required|string|max:100',
        ]);
    }

    public function validateFavorite(Request $request): array
    {

        return $this->helper->validate($request, [
            'external_id' => 'required|integer|min:1',
            'url' => 'required|string|min:1',
            'tiny_url' => 'required|string|min:1',
            'title' => 'required|string|min:1',
            'slug' => 'nullable|string|min:1',
        ]);
    }

    public function validateApiSearch(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'q' => ['required', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
    }

    public function validateApiPage(Request $request): array
    {

        return $this->helper->validateOrFail($request, [
            'page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
    }

    public function validateApiFavorite(Request $request): array
    {

        return GifPayload::only($this->helper->validateOrFail($request, GifPayload::rules()));
    }
}
