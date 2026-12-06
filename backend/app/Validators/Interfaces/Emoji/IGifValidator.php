<?php

namespace App\Validators\Interfaces\Emoji;

use App\Validators\Interfaces\Common\ICommonValidator;
use Illuminate\Http\Request;

interface IGifValidator extends ICommonValidator
{
    public function validateSearch(Request $request): array;

    public function validateFavorite(Request $request): array;

    /** `q` (search) and `page` of the GIF picker */
    public function validateApiSearch(Request $request): array;

    /** `page` of trending GIFs */
    public function validateApiPage(Request $request): array;

    /** A GIF to add to the favourites (GifPayload) */
    public function validateApiFavorite(Request $request): array;
}
