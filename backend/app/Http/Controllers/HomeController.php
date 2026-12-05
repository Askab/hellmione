<?php

namespace App\Http\Controllers;

use App\Services\Interfaces\Common\ICacheService;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\Customize\IThemeService;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\Message\IMessageService;
use App\Services\Interfaces\User\IUserService;

use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function __construct(
        protected IGroupService $groupService,
        protected IMessageService $messageService,
        protected IConfigService $configService,
        protected IUserService $userService,
        protected IThemeService $themeService,
        protected ICacheService $cacheService
    ){}

    public function boot(Request $request): JsonResponse {

        $requestedGroupId = intval($request->post('group_id'));

        $currentUser = $this->userService->getCurrentUser();

        //Set current users status to the preferred one.
        $this->userService->setStatus($currentUser->user_preferred_status_id);

        $routeList = $this->configService->getRouteList();

        if($requestedGroupId > 0) {

            $currentGroup = $this->groupService->getById($requestedGroupId,[
                'additional' => [ 'userId' => $currentUser->id ]
            ]);

            $currentUser->last_group_id = $requestedGroupId;

            $this->userService->updateSilent($currentUser->id,[
                'last_group_id' => $requestedGroupId
            ]);

        } else {
            if($currentUser->last_group_id > 0) {

                $currentGroup = $this->groupService->getById($currentUser->last_group_id,[
                    'additional' => [ 'userId' => $currentUser->id ]
                ]);
                
            } else {

                $currentGroup = $this->groupService->getTheFreshestGroup([
                    'additional' => [ 'userId' => $currentUser->id ]
                ]);
            }
        }        

        if($currentGroup != null) {
            $this->messageService->handleSeenAt($currentGroup->id);
            $usersInCall = $this->cacheService->getUsersInCall($currentGroup->id);
        } else {
            $usersInCall = [];
        }

        $groups = $this->groupService->getAllByUserId([
            'additional' => [ 'userId' => $currentUser->id ]
        ],[]);
        
        //Check if the current User in a call, and get the room id.
        if ($groups->count() > 0) {
            $currentUsersInCall = $this->cacheService->checkIfUserIsInCall($groups->pluck('id')->toArray());
        } else {
            $currentUsersInCall = 0;
        }

        //ICE servers for WebRTC
        $iceServers = $this->configService->getConfigValue('webrtc.iceServers.urls');

        return response()->json([
            'routes' => $routeList,
            'iceServers' => $iceServers,
            'currentUser' => $currentUser,
            'currentGroup' => $currentGroup,
            'currentGroupCallList' => $usersInCall,
            'currentUserInCall' => $currentUsersInCall,
            'groups' => $groups,
            'userStatuses' => $this->userService->getUserStatuses(),
            'activeTheme' => $this->themeService->getUsersActiveTheme(),
            'themes' => $this->themeService->getAll()
        ]);
    }

    public function index(string $groupId = '0'): View {

        return view('home', [
            'groupId' => intval($groupId)
        ]);
    }
}