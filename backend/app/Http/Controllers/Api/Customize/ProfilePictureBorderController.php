<?php

namespace App\Http\Controllers\Api\Customize;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProfilePictureBorderResource;
use App\Services\Interfaces\Customize\IProfilePictureBorderService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProfilePictureBorderController extends Controller
{
    public function __construct(
        protected IProfilePictureBorderService $service
    ) {}

    public function index(): AnonymousResourceCollection
    {
        return ProfilePictureBorderResource::collection($this->service->getAll());
    }
}
