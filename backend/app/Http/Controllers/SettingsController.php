<?php

namespace App\Http\Controllers;

use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Customize\IProfilePictureBorderService;
use App\Services\Interfaces\User\IUserService;

use Illuminate\Contracts\View\View;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class SettingsController extends Controller
{
    public function __construct(
        protected IUserService $userService,
        protected IProfilePictureBorderService $profilePictureBorderService,
        protected IConfigService $configService
    ) 
    {}

    public function loadMenu() : JsonResponse {

        $menu = $this->configService->getConfigValue('user.settings.menu');

        foreach ($menu as $key => $value) {

            if(isset($value['link']) && !empty($value['link']))
                $menu[$key]['link'] = route($value['link']);
        }

        return response()->json([
            'menu' => $menu
        ]);
    }

    /**
     * Loads the profile page with the user and profile picture borders.
     *
     * @return View
     */
    public function loadProfile(): JsonResponse {
        
        /*return view('settings.frame', [
            'page' => 'profile',
            'user' => $this->userService->getCurrentUser(),
            'borders' => $this->profilePictureBorderService->getAll()
        ]);*/

        return response()->json([
            'user' => $this->userService->getCurrentUser(),
            'borders' => $this->profilePictureBorderService->getAll()
        ]);
    }

    public function loadProfileOld(): View {
        
        return view('settings.frame', [
            'page' => 'profile',
            'user' => $this->userService->getCurrentUser(),
            'borders' => $this->profilePictureBorderService->getAll()
        ]);
    }
}
