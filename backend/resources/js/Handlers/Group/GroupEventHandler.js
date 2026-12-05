import axios from 'axios';
import MainHandler from '../Message/MainHandler';
import GroupMemberListHandler from '../Boot/GroupMemberListHandler';
import MainChatHandler from '../Boot/MainChatHandler';
import ScrollHandler from '../Message/ScrollHandler';
import DOMHelper from '../../Helpers/DOMHelper';
import NotificationHandler from '../Message/NotificationHandler';

export default class GroupEventHandler {
    
    static assignEventsToGroupObject(groupObjectContent, hasWindow = false) {

        groupObjectContent.addEventListener('click', (e) => {
            e.preventDefault();

            let groupId = groupObjectContent.getAttribute('data-id');

            axios.post(window.hellmione.config.urls.group.get, {
                group_id: groupId
            })
            .then(response => {

                GroupEventHandler.loadGroup(response.data.data.group, response.data.data.users_in_call, true);

                if(hasWindow) {
                    setTimeout(() => {
                        document.querySelector('#groups-modal').remove();
                        document.querySelector('.blurred-window-background').remove();
                    }, 100);
                }
            })
            .catch(error => {
                console.log(error);
            });
        });
    }

    static loadGroup(group, usersInCall = [], needMessageLoad = false){

        window.currentGroup = group;

        //Set url
        history.pushState(null, "", window.hellmione.config.urls.home.home.replace('{groupId?}', group.id));

        let messageListContainer = document.querySelector('.message-list-container');
        messageListContainer.innerHTML = '';
        const currentCallList = Object.values(usersInCall).map(userId => parseInt(userId));

        const mainChatHandler = new MainChatHandler();
        mainChatHandler.init(window.currentGroup, currentCallList);

        const groupMemberListHandler = new GroupMemberListHandler();
        
        groupMemberListHandler.init(window.currentGroup, currentCallList);

        const mainHandler = new MainHandler();
        mainHandler.init();

        const scrollHandler = new ScrollHandler({ container: messageListContainer });
        
        if(needMessageLoad == true){
            
            scrollHandler.loadMessages(Math.round(new Date().getTime() / 1000), true);
        }

        let overlay = document.querySelector('#overlay');

        if(overlay !== null) {
            if(overlay.classList.contains('overlay-open')) {
                overlay.click();
            }
        }

        axios.post(window.hellmione.config.urls.message.seenNow, {group_id: window.currentGroup.id});

        let unreadMessageCount = document.querySelector('.group-container[data-id="' + window.currentGroup.id + '"] .group-card-unread-count');

        if(unreadMessageCount !== null) {

            let unreadCount = parseInt(unreadMessageCount.innerHTML);
            window.currentUser.unreadMessagesGlobalCount -= unreadCount;

            let notificationHandler = new NotificationHandler();
            notificationHandler.setFaviconUnreadMessageCount(window.currentUser.unreadMessagesGlobalCount);
            
            unreadMessageCount.remove();
        }

        let unreadMentionCount = document.querySelector('.group-container[data-id="' + window.currentGroup.id + '"] .group-card-unread-mention-count');

        if(unreadMentionCount !== null) {
            
            unreadMentionCount.remove();
        }

        document.querySelector('.no-current-group-overlay').style.display = 'none';
    }
}