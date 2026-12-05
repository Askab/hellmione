<?php

namespace App\Http\Controllers\Emoji;

use App\Services\Interfaces\Emoji\IGifService;
use App\Validators\Interfaces\Emoji\IGifValidator;

use App\Http\Controllers\Controller;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Contracts\View\View;

class GifController extends Controller
{
    protected array $favoriteExternalIds = []; 

    public function __construct(
        protected IGifService $service,
        protected IGifValidator $validator
    ){
        $this->favoriteExternalIds = $this->service->getFavoriteExternalIds();
    }

    public function popular() : JsonResponse {
        
        return response()->json([
            'error' => false,
            'data' => $this->service->popular(),
            'favoriteExternalIds' => $this->favoriteExternalIds
        ]);
    }

    public function search(Request $request) : JsonResponse {

        $validatedData = $this->validator->validateSearch($request);

        if($validatedData['error']) {
            return response()->json($validatedData['data'], 400);
        }

        return response()->json([
            'error' => false,
            'data' => $this->service->search($validatedData['data']['query']),
            'favoriteExternalIds' => $this->favoriteExternalIds
        ]);
    }

    public function getFavorites() : JsonResponse {

        return response()->json([
            'error' => false,
            'data' => [ 
                'data' => $this->service->getFavorites()
            ],
            'favoriteExternalIds' => $this->favoriteExternalIds
        ]);
    }

    public function toggleFavorite(Request $request) : JsonResponse {

        $validatedData = $this->validator->validateFavorite($request);

        if($validatedData['error']) {
            return response()->json($validatedData['data'], 400);
        }

        return response()->json([
            'error' => false,
            'data' => [ 'status' => $this->service->toggleFavorite($validatedData['data']) ]
        ]);
    }
}
