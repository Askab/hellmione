import axios from "axios";
import HellmioneConfig from "../../Config/HellmioneConfig.js";
import MainHandler from "../Message/MainHandler.js";
import ThemesHandler from "../Themes/ThemesHandler.js";
import GroupSidebarHandler from "./GroupSidebarHandler.js";
import UserBarHandler from "./UserBarHandler.js";
import MainChatHandler from "./MainChatHandler.js";
import GroupMemberListHandler from "./GroupMemberListHandler.js";
import VoiceRoom from "../../VoiceRoom.js";
import ChatHandler from "../Message/ChatHandler.js";
import NavButtonsHandler from "../Nav/NavButtonsHandler.js";
import CommonHelper from "../../Helpers/CommonHelper.js";
import NotificationHandler from "../Message/NotificationHandler.js";
import PushNotificationHandler from "../Message/PushNotificationHandler.js";
import SidebarContextMenu from "../ContextMenu/Sidebar/SidebarContextMenu.js";

export default class StartHandler {

    requestedGroup = 0;

    constructor(requestedGroup) {
        this.requestedGroup = requestedGroup;
    }

    start() {
        console.log('=== Starting... ===');

        axios.post('/boot', {
                group_id: this.requestedGroup
            })
            .then(response => {

                window.currentGroup = response.data.currentGroup;
                window.currentUser = response.data.currentUser;

                if(window.currentGroup != null && window.currentGroup.type == 1) {
                    window.currentGroup.otherUser = window.currentGroup.members.filter(user => user.id != window.currentUser.id)[0];
                }

                window.currentUser.settings = JSON.parse(response.data.currentUser.settings.settings);

                window.hellmione = {};
                window.hellmione.config = {}
                window.hellmione.config.urls = response.data.routes;

                window.hellmione.config.webrtc = {};
                window.hellmione.config.webrtc.iceServers = [];
                window.hellmione.config.webrtc.iceServers = response.data.iceServers;

                if(window.currentUser == null){
                    window.location.href = window.hellmione.config.urls.login;
                }

                window.hellmione.config.token = document.querySelector('meta[name="csrf-token"]').getAttribute('content');

                let navButtonsHandler = new NavButtonsHandler();
                navButtonsHandler.init();

                this.setAwayStatusEvent();
                this.setPageUnloadEvent();

                /*
                * If the current user was in a call, join the call again
                 */
                if(response.data.currentUserInCall > 0){
                    window.voiceRoom = new VoiceRoom(response.data.currentUserInCall, window.currentUser.id);

                    let callInfo = document.querySelector('.call-bar');
                    callInfo.style.display = 'flex';

                    let callGroup = response.data.groups.find(group => group.id == response.data.currentUserInCall);

                    ChatHandler.refreshCallBarInfo(callGroup);
                }

                window.hellmione.screenSharing = {};

                const currentCallList = response.data.currentGroupCallList;

                console.log('Boot call list:', response.data.currentGroupCallList);
                
                const mainHandler = new MainHandler();
                mainHandler.init();

                const userBarHandler = new UserBarHandler();
                userBarHandler.init(response.data.userStatuses);

                //Load user's current theme
                window.currentUser.theme = response.data.activeTheme;
                window.currentUser.theme.data = JSON.parse(window.currentUser.theme.data);

                ThemesHandler.loadTheme(window.currentUser.theme.data);
                //Load all themes
                ThemesHandler.loadThemes(response.data.themes);

                if(window.currentGroup == null || window.currentGroup == undefined){
                    this.hideLoadingMask();
                    console.log('=== Boot finished. ===');
                    return;
                }

                const groupSidebarHandler = new GroupSidebarHandler();
                groupSidebarHandler.init(response.data.groups);

                const sidebarContextMenu = new SidebarContextMenu(document.querySelector('#context-menu-sidebar'));
                sidebarContextMenu.init();

                const mainChatHandler = new MainChatHandler();
                mainChatHandler.init(window.currentGroup, currentCallList);

                const groupMemberListHandler = new GroupMemberListHandler();
                groupMemberListHandler.init(window.currentGroup, currentCallList);

                document.querySelector('.no-current-group-overlay').style.display = 'none';

                //Handle Push Notifications
                if(window.currentUser != null){
                    PushNotificationHandler.subscribe();
                }

                //Handle unread messages number
                if(window.currentUser.unreadMessagesGlobalCount > 0){
                    const notificationHandler = new NotificationHandler();
                    notificationHandler.setFaviconUnreadMessageCount(window.currentUser.unreadMessagesGlobalCount);
                }

                //Handle received friend request number
                if(window.currentUser.received_friend_requests_number > 0){
                    document.querySelector('.nav-badge-friend-request-count').style.display = 'flex';
                    document.querySelector('.nav-badge-friend-request-count').innerHTML = window.currentUser.received_friend_requests_number;
                }

                console.log('=== Boot finished. ===');

                this.hideLoadingMask();

            }).catch(error => {
                console.log(error);
            });
    }

    hideLoadingMask() {

        setTimeout(() => {
            document.querySelector('.loading-mask').style.display = 'none';
        }, 1500);
    }

    setAwayStatusEvent(){

        let timeout;
        let requestSent = false;
        let idleTime = 1000 * 60 * HellmioneConfig.idleAfterMinutes;

        timeout = setTimeout(setIdle, idleTime);

        ["mousemove", "keydown", "scroll", "touchstart"].forEach(event => {
            document.addEventListener(event, setActive);
        });

        function setActive() {

            if(window.currentUser.status == undefined){
                return;
            }

            //If AFK
            if(window.currentUser.status.id == 2 && requestSent == false) {

                requestSent = true;

                axios
                .get(window.hellmione.config.urls.user.setStatus.replace(/(?:0+)$/, HellmioneConfig.userStatusIds.online))
                .then(response => {
                    document.querySelector('.user-status-img-ctr img').src = CommonHelper.getImagePreviewUrl(response.data.data.status.file_id);
                    document.querySelector('.user-status-img-ctr img').parentNode.title = response.data.data.status.name;

                    window.currentUser.status = response.data.data.status;

                    clearTimeout(timeout);
                    timeout = setTimeout(setIdle, idleTime);
                    requestSent = false;
                });
            }
        }

        function setIdle() {

            if(window.currentUser.status.id != HellmioneConfig.userStatusIds.online) {
                return;
            }

            axios
                .get(window.hellmione.config.urls.user.setStatus.replace(/(?:0+)$/, HellmioneConfig.userStatusIds.afk))
                .then(response => {
                    document.querySelector('.user-status-img-ctr img').src = CommonHelper.getImagePreviewUrl(response.data.data.status.file_id);
                    document.querySelector('.user-status-img-ctr img').parentNode.title = response.data.data.status.name;

                    window.currentUser.status = response.data.data.status;
                });
        }
    }

    setPageUnloadEvent() {
        window.addEventListener('beforeunload', () => {

            axios
                .get(window.hellmione.config.urls.user.setStatus.replace(/(?:0+)$/, HellmioneConfig.userStatusIds.offline))
                .then(response => {
                    document.querySelector('.user-status-img-ctr img').src = CommonHelper.getImagePreviewUrl(response.data.data.status.file_id);
                    document.querySelector('.user-status-img-ctr img').parentNode.title = response.data.data.status.name;

                    window.currentUser.status = response.data.data.status;
                });
        });
    }
}