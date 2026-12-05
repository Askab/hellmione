<?php

namespace App\Services\User;

use App\Events\PrivateWebsocket;
use App\Models\UsersUsersConnection;
use App\Repositories\Interfaces\Common\ISettingsRepository;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Common\ICoverPictureService;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Interfaces\User\IUserService;

use App\Models\User;
use App\Repositories\Interfaces\User\IUserRepository;

use Auth;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Hash;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Http\Request;

class UserService implements IUserService {

    public function __construct(
        protected IUserRepository $repository,
        protected IConfigService $configService,
        protected IProfilePictureService $profilePictureService,
        protected ICoverPictureService $coverPictureService,
        protected ISettingsRepository $settingsRepository
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : User|null {

        return $this->repository->getById($id);
    }

    public function getByEmail($email) : User|null {
        
        return $this->repository->getByEmail($email);
    }

    public function getUserStatuses() : Collection {
        
        return $this->repository->getUserStatuses();
    }

    public function getCurrentUser() : User|null {
        
        return Auth::user()->load(
            ['profilePicture.border', 'coverPicture', 'settings','status']
        ) ?? null;
    }

    public function getUsersFriends() : SupportCollection {

        $currentUser = $this->getCurrentUser();
        
        return $this->repository->getUsersFriends( $currentUser->id );
    }

    public function getUsersMutualFriends(int $otherUserId) : Collection {

        $currentUser = $this->getCurrentUser();
        
        return $this->repository->getUsersMutualFriends( $currentUser->id, $otherUserId );
    }

    public function getUsersPendingFriendRequests() : SupportCollection {

        $currentUser = $this->getCurrentUser();
        
        return $this->repository->getUsersPendingFriendRequests( $currentUser->id );
    }

    public function sendFriendRequestById(int $userId) : bool {

        $currentUser = $this->getCurrentUser();

        $result = $this->repository->sendFriendRequest($currentUser->id, $userId);

        if($result === true){

            event(new PrivateWebsocket(
                $userId,
                [
                    'error' => false,
                    'data' => [
                        'type' => 'user.friendRequest',
                        'data' => [
                            'user' => $currentUser,
                        ] 
                    ]
                ]
            ));
        }

        return $result;
    }

    public function sendFriendRequest(string $receiverEmail) : bool {

        $currentUser = $this->getCurrentUser();

        $receiver = $this->getByEmail($receiverEmail);

        if($receiver === null) {

            return false;
        }

        $receiverId = $receiver->id;

        $result = $this->repository->sendFriendRequest($currentUser->id, $receiverId);

        if($result === true){

            event(new PrivateWebsocket(
                $receiverId,
                [
                    'error' => false,
                    'data' => [
                        'type' => 'user.friendRequest',
                        'data' => [
                            'user' => $currentUser,
                        ] 
                    ]
                ]
            ));
        }

        return $result;
    }

    public function getFriendStatus(int $otherUserId) : UsersUsersConnection|null {

        $currentUser = $this->getCurrentUser();

        return $this->repository->getFriendStatus($currentUser->id, $otherUserId);
    }

    public function acceptFriendRequest(int $requesterId) : bool {

        $currentUser = $this->getCurrentUser();

        return $this->repository->acceptFriendRequest($currentUser->id, $requesterId);
    }

    public function declineFriendRequest(int $requesterId) : bool {

        $currentUser = $this->getCurrentUser();

        return $this->repository->declineFriendRequest($currentUser->id, $requesterId);
    }

    public function cancelFriendRequest(int $receiverId) : bool {

        $currentUser = $this->getCurrentUser();

        return $this->repository->cancelFriendRequest($currentUser->id, $receiverId);
    }

    public function removeFriend(int $friendId) : bool {

        $currentUser = $this->getCurrentUser();

        return $this->repository->removeFriend($currentUser->id, $friendId);
    }

    public function getUsersFiles() : Collection {

        $currentUser = $this->getCurrentUser();
        
        return $this->repository->getUsersFiles( $currentUser->id );
    }

    public function create(array $data) : User|null {

        $data['html_name'] = $data['name'];
        $data['user_status_id'] = $this->configService->getConfigValue('user.statuses.offline');

        $model = $this->repository->create($data);

        if($model !== null){

            /**
             * Default profile picture
             */
             $this->profilePictureService->refresh([
                'file_id' => $this->configService->getConfigValue('user.register.default_profile_picture_file_id'),
                'profile_pictureable_id' => $model->id,
                'profile_pictureable_type' => User::class,
                'profile_picture_border_id' => 0,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            /**
             * Default cover picture
             */
            $this->coverPictureService->refresh([
                'file_id' => $this->configService->getConfigValue('user.register.default_cover_picture_file_id'),
                'cover_pictureable_id' => $model->id,
                'cover_pictureable_type' => User::class,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            /**
             * Default settings
             */
            $settingsJson = file_get_contents(  storage_path('defaults/user/settings.json') );

            $this->settingsRepository->create([
                'user_id' => $model->id,
                'settings' => $settingsJson,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            /**
            * Send verification email
            */
            $model->sendEmailVerificationNotification();

            return $model;
        }

        return null;
    }

    public function verify(int $id, string $hash) : bool {
        
        $user = $this->repository->getById($id);

        if($user === null || ! hash_equals(sha1($user->getEmailForVerification()), $hash)){

            return false;
        }

        if($user->hasVerifiedEmail()){

            return false;
        }

        return $user->markEmailAsVerified() && $user->save();
    }

    public function update(int $id, array $data) : bool {

        /**
         * @todo refactor
         */
        $this->handlePictures($id, $data);

        $data['html_name'] = $data['name'];
        $data['name'] = html_entity_decode(strip_tags(trim($data['name'])), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        
        if($this->repository->update($id, $data)){

            $userObject = $this->repository->getById($id);

            //Send WS event to all user
            foreach($this->getAll() as $user){

                event(new PrivateWebsocket($user->id, [
                    'error' => false,
                    'data' => [
                        'type' => 'user.updated',
                        'data' => $userObject
                    ]
                ]));
            }

            return true;
        }

        return false;
    }

    public function updateSilent(int $id, array $data) : bool {
        
        return $this->repository->update($id, $data);
    }

    public function updatePassword(array $data) : int {

        $userModel = $this->getCurrentUser();

        if(!Hash::check($data['current_password'], $userModel->password)){

            return 1;
        }

        if($data['current_password'] == $data['new_password']){

            return 2;
        }

        if($data['new_password'] != $data['new_password_confirmation']){

            return 3;
        }

        $data['new_password'] = Hash::make($data['new_password']);

        return $this->repository->updatePassword($userModel->id, $data) ? 0 : 4;
    }

    public function sendResetPasswordEmail(Request $request) : bool {

        $status = Password::sendResetLink(
            $request->only('email')
        );
    
        return $status === Password::ResetLinkSent;
    }

    public function resetPassword(Request $request, string $token) : bool {

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill([
                    'password' => Hash::make($password)
                ])->setRememberToken(Str::random(60));
    
                $user->save();
    
                event(new PasswordReset($user));
            }
        );

        return $status === Password::PASSWORD_RESET;
    }

    public function setStatus(int $id, bool $isPreferredId = true) : bool {

        $currentUser = $this->getCurrentUser();

        $statusConfig = $this->configService->getConfigValue('user.statuses');

        if($id == $statusConfig['offline']){
            $isPreferredId = false;
        }

        //If the user chose the invisible status
        if($id == $statusConfig['invisible']){

            $id = $statusConfig['offline'];
        }
        
        if($this->repository->setStatus($currentUser->id, $id, $isPreferredId)){

            $currentUser->refresh();

            foreach($this->getAll() as $user){

                event(new PrivateWebsocket($user->id, [
                    'error' => false,
                    'data' => [
                        'type' => 'user.statusUpdated',
                        'data' => [
                            'status_id' => $id,
                            'status_name' => $currentUser->status->name,
                            'status_file_id' => $currentUser->status->file_id,
                            'user_id' => $currentUser->id
                        ]
                    ]
                ]));
            }

            return true;
        }

        return false;
    }

    public function setLastGroupId(int $groupId) : bool {

        $userId = $this->getCurrentUser()->id;

        return $this->repository->setLastGroupId($userId, $groupId);
    }

    /**
     * Handle user status after login
     *
     * @param bool $isLoggedIn
     */
    public function handleAuthStatus(bool $isLoggedIn): User {

        $currentUser = $this->getCurrentUser();
        $statuses = $this->configService->getConfigValue('user.statuses');
        
        //If the user was online AND not invisible
        if($currentUser->status->id <= $statuses['offline'] && $isLoggedIn == false) {

            $this->setStatus($statuses['offline'], false);
            
        } else {
            
            //If the user was invisible
            if($currentUser->user_preferred_status_id == $statuses['invisible']) {

                $this->setStatus($statuses['offline'], false);

            } else if(
                        $currentUser->user_preferred_status_id >= $statuses['busy'] 
                        && $currentUser->user_preferred_status_id <= $statuses['gone-face-washing']
            ) {

                $this->setStatus($currentUser->user_preferred_status_id, false);
            }
            else {

                $this->setStatus($statuses['available'], false);
            }
        }

        //$currentUser->refresh();

        return $currentUser;
    }

    public function delete(int $id) : bool {
        
        if($this->repository->delete($id)){

            return true;
        }

        return false;
    }

    protected function handlePictures(int $userId, array $data) {

        /**
         * Profile Picture
         */
        if(isset($data['profile_picture_id'])){

            $data['profile_picture_id'] = (int) $data['profile_picture_id'];

            $this->profilePictureService->refresh([
                'file_id' => $data['profile_picture_id'],
                'profile_pictureable_id' => $userId,
                'profile_pictureable_type' => User::class,
                'profile_picture_border_id' => $data['profile_picture_border_id'] ?? 0,
                'created_at' => now(),
                'updated_at' => now()
            ]);
        }
        
        if(isset($data['profile_picture_border_id'])){

            $data['profile_picture_border_id'] = (int) $data['profile_picture_border_id'];

            $this->profilePictureService->update([
                'profile_pictureable_id' => $userId,
                'profile_pictureable_type' => User::class,
                'profile_picture_border_id' => $data['profile_picture_border_id']
            ]);
        } else if(! isset($data['profile_picture_border_id'])) {

            $this->profilePictureService->update([
                'profile_pictureable_id' => $userId,
                'profile_pictureable_type' => User::class,
                'profile_picture_border_id' => 0
            ]);
        }

        /**
         * Cover picture
         */
        if(isset($data['cover_picture_id'])){

            $data['cover_picture_id'] = (int) $data['cover_picture_id'];

            $this->coverPictureService->refresh([
                'file_id' => $data['cover_picture_id'],
                'cover_pictureable_id' => $userId,
                'cover_pictureable_type' => User::class,
                'created_at' => now(),
                'updated_at' => now()
            ]);
        } else {

            $this->coverPictureService->update([
                'cover_pictureable_id' => $userId,
                'cover_pictureable_type' => User::class,
                'file_id' => 0
            ]);
        }
    }
}