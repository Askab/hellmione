<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\Auth\IAuthValidator;

use Illuminate\Foundation\Auth\EmailVerificationRequest;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

use Auth;

class AuthController extends Controller
{
    public function __construct(
        protected IAuthValidator $validator,
        protected IUserService $userService,
        protected IConfigService $configService
    ) {}

    public function loginPage() {

        if (Auth::check()) {
            return redirect()->route('home');
        }

        $isRegisterActive = $this->configService->getConfigValue('user.register.is_active');

        return view('auth.login', [
            'isRegisterActive' => $isRegisterActive
        ]);
    }

    public function registerPage() {

        if (Auth::check()) {
            return redirect()->route('home');
        }

        $isRegisterActive = $this->configService->getConfigValue('user.register.is_active');

        if($isRegisterActive == false){
            return redirect()->route('login');
        }

        return view('auth.register');
    }

    public function register(Request $request): JsonResponse {

        $isRegisterActive = $this->configService->getConfigValue('user.register.is_active');

        if($isRegisterActive == false){

            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.register-is-disabled') ]
                ]
            ]);
        }

        $validatedData = $this->validator->validateRegister($request);

        if($validatedData['error'] == true){
            
            return response()->json($validatedData['data'], 400);
        }

        $userModel = $this->userService->create($validatedData['data']);

        return response()->json([
            'error' => false,
            'data' => [
                'messages' => [ __('auth.registration-success') ]
            ]
        ]);
    }

    public function registerVerify(int $id, string $hash)  {
        
        $message = '';

        if($this->userService->verify($id, $hash)){

            $message = __('auth.registration-success');
        } else {

            $message = __('auth.registration-failed');
        }

        return view('auth.register-verify', [
            'message' => $message
        ]);
    }

    public function login(Request $request): JsonResponse {
    
        $credentials = $this->validator->validateAuth($request);

        if($credentials['error'] == true){
            
            return response()->json($credentials['data'], 400);
        }

        $userModel = $this->userService->getByEmail($credentials['data']['email']);

        if($userModel === null){

            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.wrong-email-or-password') ]
                ]
            ], 400);
        }

        if(Hash::check($credentials['data']['password'], $userModel->password)){

            $rememberMe = $credentials['data']['remember_me'] ?? false;

            if (Auth::attempt($credentials['data'], $rememberMe)) {

                $request->session()->regenerate();

                //Status
                $userModel = $this->userService->handleAuthStatus(true);

                return response()->json([
                    'error' => false,
                    'data' => [
                        'url' => route('home')
                    ]
                ]);

            } else {

                return response()->json([
                    'error' => true,
                    'data' => [
                        'messages' => [ __('auth.wrong-email-or-password') ]
                    ]
                ], 400);
            }

        } else {

            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.wrong-email-or-password') ]
                ]
            ], 400);
        }
    
    }

    public function logout() {

        //Status
        $this->userService->handleAuthStatus(false);

        auth()->logout();

        session()->invalidate();
        
        session()->regenerateToken();

        return redirect()->route('login');
    }

    public function forgotPasswordPage(){

        return view('auth.forgot-password');
    }

    public function forgotPassword(Request $request) {

        $validatedData = $this->validator->validateForgotPassword($request);

        if($validatedData['error'] == true){
            
            return response()->json($validatedData['data'], 400);
        }

        $userModel = $this->userService->getByEmail($validatedData['data']['email']);

        if($userModel === null){

            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.wrong-email') ]
                ]
            ], 400);
        }

        $this->userService->sendResetPasswordEmail($request);

        return response()->json([
            'error' => false,
            'data' => [
                'messages' => [ __('auth.reset-password-email-sent') ]
            ]
        ]);
    }

    public function resetPasswordPage(){

        return view('auth.reset-password');
    }

    public function resetPassword(Request $request) {

        $validatedData = $this->validator->validateResetPassword($request);

        if($validatedData['error'] == true){
            
            return response()->json($validatedData['data'], 400);
        }

        $userModel = $this->userService->getByEmail($validatedData['data']['email']);

        if($userModel === null){

            return response()->json([
                'error' => true,
                'data' => [
                    'messages' => [ __('auth.wrong-email') ]
                ]
            ], 400);
        }

        $this->userService->resetPassword($request, $validatedData['data']['token']);

        return response()->json([
            'error' => false,
            'data' => [
                'messages' => [ __('auth.password-reset-success') ]
            ]
        ]);
    }
}