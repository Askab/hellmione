import axios from "axios";

import DOMHelper from "../../../Helpers/DOMHelper";
import DateHelper from "../../../Helpers/DateHelper";
import RefreshHandler from "../../Refresh/RefreshHandler";
import MessageBlock from '/resources/js/Templates/Messages/MessageBlock.js';
import LinkPreviewBlock from "../../../Templates/Messages/LinkPreviewBlock";
import GroupTemplates from "../../../Templates/Groups/GroupTemplates";
import GroupMemberListHandler from "../../Boot/GroupMemberListHandler";
import NotificationHandler from "../../Message/NotificationHandler";

export default class Message {

    config = {
        urls: {
            group: '/home/{groupId}',
            seenNow: '/message/seen-now/{groupId}'
        }
    };

    constructor() {}

    new(data) {
        
        let refreshHandler = new RefreshHandler();
        data.group.display_profile_picture = data.group.profile_picture;

        refreshHandler.refreshGroupSidebarLatestMessage(data, this.config.urls.group.replace('{groupId}', data.group_id));

        if(
            (data.author.id == window.currentUser.id && data.type > 1 && data.type < 5 && window.currentGroup == null)
            ||
            (data.author.id == window.currentUser.id && data.type > 1 && data.type < 5 && window.currentGroup.id == data.group_id)
        ) {
            window.location.reload();
        }

        if(window.currentGroup.id != data.group_id) {
            
            //Refresh favicon unread counter
            window.currentUser.unreadMessagesGlobalCount += 1;

            let notificationHandler = new NotificationHandler();
            notificationHandler.setFaviconUnreadMessageCount(window.currentUser.unreadMessagesGlobalCount);

            return;
        }

        if(window.currentGroup.id == data.group_id && data.type > 1 && data.type < 5){
            window.location.reload();
        }

        let seenByContainer = document.querySelector('.message-read-by-users-container');

        if(seenByContainer !== null) {
            seenByContainer.remove();
        }

        refreshHandler.refreshGroupSidebarLatestMessage(data, this.config.urls.group.replace('{groupId}', data.group_id));

        //Check if the page is visible. If so, mark the message as seen
        if (document.visibilityState === 'visible' && window.currentGroup.id == data.group_id) {

            axios.post(window.hellmione.config.urls.message.seenNow, {group_id: data.group_id});
        } else {

            window.currentGroup.hasUnseenMessages = true;
        }

        let messageBlock = new MessageBlock(data, data.group.display_profile_picture);
        document.querySelector('.message-list-container').appendChild(messageBlock.content(data, window.currentUser));

        setTimeout(() => {
            DOMHelper.scrollToBottom('.message-list-container');
        }, 100);
    }

    edited(data) {

        let messageDomElement = document.querySelector(`.message-list-container .message-container[data-id="${data.id}"]`);

        if(messageDomElement == null) {
            return;
        }

        let editedDate = DateHelper.getJsClientDate(data.updated_at, true);

        let editedSpan = DOMHelper.makeObject('span', {
            classes: ['message-edited'],
            innerHTML: ' (<i class="fas fa-edit"></i>)',
            title: DateHelper.getRelativeTimeFormat(editedDate.getTime())
        });

        messageDomElement.querySelector('.message-html-content').innerHTML = data.message;
        messageDomElement.querySelector('.message-html-content').appendChild(editedSpan);
        let messageHeader = messageDomElement.querySelector('.message-data-header');

        if(messageHeader == null)
        {
            return;
        }

        //Edit date span
        if(messageHeader.querySelector('.message-edit-date') !== null) {
            messageHeader.querySelector('.message-edit-date').remove();
        }

        let editDateSpan = document.createElement('span');
        editDateSpan.classList.add('message-edit-date');
        editDateSpan.innerHTML = ` (<i class="fas fa-edit"></i>` + DateHelper.getRelativeTimeFormat(editedDate.getTime()) + `)`;

        messageHeader.appendChild(editDateSpan);

        let sideBarGroupContainer = document.querySelector('.group-container[data-id="' + data.group_id + '"]');

        if(sideBarGroupContainer == null) {
            return;
        }

        let latestMessage = sideBarGroupContainer.querySelector('.group-card-latest-message[message-id="' + data.id + '"]');

        if(latestMessage == null) {
            return;
        }

        latestMessage.innerHTML = data.clean_content.substr(0, 50);
    }

    deleted(data) {

        let messageDomElement = document.querySelector(`.message-list-container .message-container[data-id="${data.id}"]`);

        if(messageDomElement == null) {
            return;
        }

        messageDomElement.remove();

        let sideBarGroupContainer = document.querySelector('.group-container[data-id="' + data.group_id + '"]');

        if(sideBarGroupContainer == null) {
            return;
        }

        let latestMessage = sideBarGroupContainer.querySelector('.group-card-latest-message[message-id="' + data.id + '"]');

        if(latestMessage == null) {
            return;
        }

        latestMessage.innerHTML = `< Message deleted >`;
    }

    seenAt(data) {

        let messageDomElement = document.querySelectorAll(`.message-list-container .message-container`);
        let lastMessageDomElement = messageDomElement[messageDomElement.length - 1];

        //Check if the last message is from the user. If so, do nothing
        if(lastMessageDomElement !== null) {
            if(lastMessageDomElement.getAttribute('data-user-id') == data.user.id) {
                return;
            }
        }

        let usersWhoSeen = document.querySelector('.message-read-by-users-container');
        let messageReadByUser = document.querySelector(`.message-read-by-user[data-id="${data.user.id}"]`);

        if(usersWhoSeen === null) {
            usersWhoSeen = document.createElement('div');
            usersWhoSeen.classList.add('message-read-by-users-container');
            document.querySelector('.message-list-container').appendChild(usersWhoSeen);
        }

        //Format data.seen_at
        data.seen_at = new Date(data.seen_at).toLocaleString('hu-HU', {
            year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'});

        if(messageReadByUser !== null)
        {
            messageReadByUser.querySelector('.message-read-by-user-timestamp').innerHTML = data.seen_at;
        } else  {
            let groupTemplates = new GroupTemplates();
            usersWhoSeen.appendChild(groupTemplates.groupInsertUserSeenItem(data.user, data.seen_at));
            groupTemplates = null;
        }

        DOMHelper.scrollToBottom('.message-list-container');
    }

    attachmentDeleted(data) {

        let messageDomElement = document.querySelector(`.message-list-container .message-container[data-id="${data.id}"]`);

        if(messageDomElement == null) {
            return;
        }

        let messageFile = messageDomElement.querySelector('.message-files-container .message-file[data-id="' + data.file_id + '"]');

        if(messageFile == null) {
            return;
        }

        messageFile.remove();
    }

    embed(data) {

        let messageDomElement = document.querySelector(`.message-list-container .message-container[data-id="${data.message.id}"] .message-body-container .message-data-container`);

        if(messageDomElement == null) {
            return;
        }

        messageDomElement.appendChild(LinkPreviewBlock.content(data.metadata));

        DOMHelper.scrollToBottom('.message-list-container');
    }

    typing(data) {

        if(data.group_id != window.currentGroup.id) {
            return;
        }

        let groupMemberListHandler = new GroupMemberListHandler();
        groupMemberListHandler.typing(data);
    }
}