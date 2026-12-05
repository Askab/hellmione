<?php

namespace App\Http\Controllers\Common;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\Common\ISettingsService;
use App\Validators\Interfaces\Common\ISettingsValidator;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;

class SettingsController extends Controller
{
    public function __construct(
        protected ISettingsService $service,
        protected ISettingsValidator $validator
    ){}

    public function set(Request $request): JsonResponse
    {
        $validationResult = $this->validator->validateSet($request);

        if($validationResult['error']){

            return response()->json([
                'error' => true,
                'data' => $validationResult['data']
            ]);
        }

        $key = $validationResult['data']['key'];
        $value = $validationResult['data']['value'];

        $setAction = $this->service->set($key, $value);

        if($setAction){

            return response()->json([
                'error' => false,
                'data' => $setAction
            ]);
        } else {

            return response()->json([
                'error' => true,
                'data' => $setAction
            ]);
        }
    }
}
