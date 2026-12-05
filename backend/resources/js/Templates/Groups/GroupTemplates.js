import CommonHelper from '../../Helpers/CommonHelper';
import DateHelper from '../../Helpers/DateHelper';

export default class GroupTemplates {

    constructor() {}

    groupSidebarUserBlock(group, groupUrl, message = null) {

        let currentUserMentioned = (
            message != null &&
            message.mentions != null &&
            message.mentions.length > 0 && 
            message.mentions.filter(
                mention => mention.mentioned_user_id == window.currentUser.id
            ).length > 0
        );

        let otherMember = group.members
            .filter(member => member.id !== window.currentUser.id)[0];

        let groupLink = document.createElement('a');
        groupLink.href = window.hellmione.config.urls.home.home.replace('{groupId?}', group.id);
        groupLink.classList.add('group-container-link');
        groupLink.setAttribute('data-id', group.id);

        let maxMessageCreatedAt = DateHelper.getJsClientDate(group.messages_max_created_at ?? group.latest_message.created_at) ?? null;
        let groupPinnedAt = (group.pinned_at != null ? DateHelper.getJsClientDate(group.pinned_at) : null);
        let mutedUntil = group.muted_until != null ? DateHelper.getJsUTCDate(group.muted_until) : null;

        let groupContainer = document.createElement('div');
        groupContainer.classList.add('group-container');
        groupContainer.setAttribute('data-id', group.id);
        groupLink.setAttribute('data-updated', maxMessageCreatedAt?.getTime() ?? 0);
        groupLink.setAttribute('data-pinned', groupPinnedAt?.getTime() ?? 0);
        groupLink.setAttribute('data-muted-until', mutedUntil?.getTime() ?? 0);

        if(mutedUntil != null){
            groupLink.classList.add('group-muted');
        }

        let groupCardData = document.createElement('div');
        groupCardData.classList.add('group-card-data');

        /**
         * Profile Picture
         */
        let profilePictureHolder = document.createElement('div');
        profilePictureHolder.classList.add('profile-picture-holder');
        profilePictureHolder.classList.add('group-sidebar-profile-picture-holder');
        profilePictureHolder.setAttribute('data-user-id', otherMember.id);
        
        if(group.display_profile_picture != null){

            let messageProfilePictureImage = document.createElement('img');
            messageProfilePictureImage.classList.add('realtime-update-profile-picture');
            messageProfilePictureImage.src = CommonHelper.getImagePreviewUrl(group.display_profile_picture.file_id); 

            profilePictureHolder.appendChild(messageProfilePictureImage);

            if(group.display_profile_picture.border != null){

                let profilePictureBorder = document.createElement('div');
                profilePictureBorder.classList.add('profile-picture-border');
                profilePictureBorder.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(group.display_profile_picture.border.file_id) + ')';

                profilePictureHolder.appendChild(profilePictureBorder);
            }      
        }

        groupCardData.appendChild(profilePictureHolder);

        /**
         * Data
         */
        let groupCardMeta = document.createElement('div');
        groupCardMeta.classList.add('group-card-meta');

        let groupCardNameContainer = document.createElement('div');
        groupCardNameContainer.classList.add('group-card-name-container');

        let groupCardName = document.createElement('span');
        groupCardName.classList.add('group-card-name');

        //If it's pinned
        if(group.pinned_at != null) {
            let pinnedIcon = document.createElement('i');
            pinnedIcon.classList.add('group-pinned-icon');
            pinnedIcon.classList.add('fas');
            pinnedIcon.classList.add('fa-thumbtack');
            groupCardName.appendChild(pinnedIcon);
        }

        //Unread mention count
        if(currentUserMentioned && (window.currentGroup == null || window.currentGroup.id != group.id) && group.unread_mentions_count > 0) {

            let groupCardUnreadMentionCount = document.createElement('span');
            groupCardUnreadMentionCount.classList.add('group-card-unread-mention-count');
            groupCardUnreadMentionCount.innerHTML = '@';

            let countSpan = document.createElement('span');
            countSpan.innerHTML = group.unread_mentions_count;
            groupCardUnreadMentionCount.appendChild(countSpan);

            groupCardName.appendChild(groupCardUnreadMentionCount);
        }

        //Unread message count
        if(group.unread_count > 0 && (window.currentGroup == null || window.currentGroup.id != group.id)) {
            let groupCardUnreadCount = document.createElement('span');
            groupCardUnreadCount.classList.add('group-card-unread-count');
            groupCardUnreadCount.innerHTML = group.unread_count;

            groupCardName.appendChild(groupCardUnreadCount);
        }

        let nameSpan = document.createElement('span');
        nameSpan.classList.add('sidebar-user-name');
        nameSpan.setAttribute('data-user-id', otherMember.id);
        nameSpan.innerHTML = otherMember.html_name ?? otherMember.name;
        groupCardName.appendChild(nameSpan);

        let groupCardTitle = document.createElement('span');
        groupCardTitle.classList.add('group-card-title');

        let userTitleBracketOpen = document.createElement('span');
        userTitleBracketOpen.classList.add('user-title-bracket');
        userTitleBracketOpen.innerHTML = ' [ ';

        let messageTitle = document.createElement('span');
        messageTitle.classList.add('message-title');
        messageTitle.innerHTML = otherMember.title;

        let userTitleBracketClose = document.createElement('span');
        userTitleBracketClose.classList.add('user-title-bracket');
        userTitleBracketClose.innerHTML = ' ]';

        groupCardTitle.appendChild(userTitleBracketOpen);
        groupCardTitle.appendChild(messageTitle);
        groupCardTitle.appendChild(userTitleBracketClose);

        groupCardNameContainer.appendChild(groupCardName);
        groupCardNameContainer.appendChild(groupCardTitle);

        let groupCardLatestMessage = document.createElement('span');
        groupCardLatestMessage.classList.add('group-card-latest-message');
        groupCardLatestMessage.setAttribute('message-id', group.latest_message?.id ?? 0);
        groupCardLatestMessage.innerHTML = this.groupSidebarLastMessageBody(group.latest_message).innerHTML;

        groupCardMeta.appendChild(groupCardNameContainer);
        groupCardMeta.appendChild(groupCardLatestMessage);

        groupCardData.appendChild(groupCardMeta);

        //Last message date
        let groupCardLatestMessageDateContainer = document.createElement('div');
        groupCardLatestMessageDateContainer.classList.add('group-card-latest-message-date-container');

        let groupCardLatestMessageDate = document.createElement('span');
        groupCardLatestMessageDate.classList.add('group-card-latest-message-date');
        groupCardLatestMessageDate.innerHTML = CommonHelper.compactTimeAgo(maxMessageCreatedAt?.getTime() ?? 0);

        groupCardLatestMessageDateContainer.appendChild(groupCardLatestMessageDate);
        
        groupContainer.appendChild(groupCardData);

        groupCardData.appendChild(groupCardLatestMessageDateContainer);

        groupLink.appendChild(groupContainer);

        return groupLink;
    }

    groupSidebarGroupBlock(group, message) {

        let currentUserMentioned = false

        if(message != undefined){

            currentUserMentioned = (
                message.mentions != null &&
                message.mentions.length > 0 && 
                message.mentions.filter(
                    mention => mention.mentioned_user_id == window.currentUser.id
                ).length > 0
            );
        }

        let groupLink = document.createElement('a');
        groupLink.href = window.hellmione.config.urls.home.home.replace('{groupId?}', group.id);
        groupLink.classList.add('group-container-link');
        groupLink.setAttribute('data-id', group.id);

        let maxMessageCreatedAt = new Date(group.messages_max_created_at ?? group.latest_message.created_at) ?? null;
        let groupPinnedAt = (group.pinned_at != null ? DateHelper.getJsClientDate(group.pinned_at) : null);
        let mutedUntil = group.muted_until != null ? new Date(group.muted_until) : null;

        let groupContainer = document.createElement('div');
        groupContainer.classList.add('group-container');
        groupContainer.setAttribute('data-id', group.id);
        groupLink.setAttribute('data-updated', maxMessageCreatedAt?.getTime() ?? 0);
        groupLink.setAttribute('data-pinned', groupPinnedAt?.getTime() ?? 0);
        groupLink.setAttribute('data-muted-until', mutedUntil?.getTime() ?? 0);

        if(mutedUntil != null){
            groupLink.classList.add('group-muted');
        }

        let groupCardData = document.createElement('div');
        groupCardData.classList.add('group-card-data');

        /**
         * Profile Picture
         */
        let profilePictureHolder = document.createElement('div');
        profilePictureHolder.classList.add('profile-picture-holder');
        profilePictureHolder.classList.add('group-sidebar-profile-picture-holder');
        profilePictureHolder.setAttribute('data-group-id', group.id);

        if(group.display_profile_picture != null){

            let messageProfilePictureImage = document.createElement('img');
            messageProfilePictureImage.src = CommonHelper.getImagePreviewUrl(group.display_profile_picture.file_id);

            profilePictureHolder.appendChild(messageProfilePictureImage);

            if(group.display_profile_picture.border != null){

                let profilePictureBorder = document.createElement('div');
                profilePictureBorder.classList.add('profile-picture-border');
                profilePictureBorder.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(group.display_profile_picture.border.file_id) + ')';

                profilePictureHolder.appendChild(profilePictureBorder);
            }      
        }

        groupCardData.appendChild(profilePictureHolder);

        /**
         * Data
         */
        let groupCardMeta = document.createElement('div');
        groupCardMeta.classList.add('group-card-meta');

        let groupCardNameContainer = document.createElement('div');
        groupCardNameContainer.classList.add('group-card-name-container');

        let groupCardName = document.createElement('span');
        groupCardName.classList.add('group-card-name');

        //If it's pinned
        if(group.pinned_at != null) {
            let pinnedIcon = document.createElement('i');
            pinnedIcon.classList.add('group-pinned-icon');
            pinnedIcon.classList.add('fas');
            pinnedIcon.classList.add('fa-thumbtack');
            groupCardName.appendChild(pinnedIcon);
        }

        //Unread mention count
        if(currentUserMentioned && (window.currentGroup == null || window.currentGroup.id != group.id) && group.unread_mentions_count > 0) {

            let groupCardUnreadMentionCount = document.createElement('span');
            groupCardUnreadMentionCount.classList.add('group-card-unread-mention-count');
            groupCardUnreadMentionCount.innerHTML = '@';

            let countSpan = document.createElement('span');
            countSpan.innerHTML = group.unread_mentions_count;
            groupCardUnreadMentionCount.appendChild(countSpan);

            groupCardName.appendChild(groupCardUnreadMentionCount);
        }

        // Unread message count
        if(group.unread_count > 0 && (window.currentGroup == null || window.currentGroup.id != group.id)) {
            let groupCardUnreadCount = document.createElement('span');
            groupCardUnreadCount.classList.add('group-card-unread-count');
            groupCardUnreadCount.innerHTML = group.unread_count;

            groupCardName.appendChild(groupCardUnreadCount);
        }

        let nameSpan = document.createElement('span');
        nameSpan.innerHTML = group.name;
        nameSpan.classList.add('sidebar-user-name');
        groupCardName.appendChild(nameSpan);

        let groupCardTitle = document.createElement('span');
        groupCardTitle.classList.add('group-card-title');

        let userTitleBracketOpen = document.createElement('span');
        userTitleBracketOpen.classList.add('group-card-title-bracket');
        userTitleBracketOpen.innerHTML = ' < ';

        let messageTitle = document.createElement('span');
        messageTitle.classList.add('group-card-title-name');
        messageTitle.innerHTML = group.title;

        let userTitleBracketClose = document.createElement('span');
        userTitleBracketClose.classList.add('group-card-title-bracket');
        userTitleBracketClose.innerHTML = ' >';

        groupCardTitle.appendChild(userTitleBracketOpen);
        groupCardTitle.appendChild(messageTitle);
        groupCardTitle.appendChild(userTitleBracketClose);

        groupCardNameContainer.appendChild(groupCardName);
        groupCardNameContainer.appendChild(groupCardTitle);

        /**
         * Member count
         */
        let groupCardMemberCount = document.createElement('span');
        groupCardMemberCount.classList.add('group-card-member-count');
        let memberCountI = document.createElement('i');
        memberCountI.classList.add('fa');
        memberCountI.classList.add('fa-users');
        groupCardMemberCount.appendChild(memberCountI);

        let groupCardMemberCountNumber = document.createElement('span');
        groupCardMemberCountNumber.innerHTML = ' ' + group.members_count;

        groupCardMemberCount.appendChild(groupCardMemberCountNumber);

        let groupCardLatestMessageContainer = document.createElement('span');
        groupCardLatestMessageContainer.classList.add('group-card-latest-message-container');
        groupCardLatestMessageContainer.innerHTML = ' | &nbsp' + this.groupSidebarLastMessageBody(message).innerHTML;

        groupCardMemberCount.appendChild(groupCardLatestMessageContainer);

        groupCardMeta.appendChild(groupCardNameContainer);
        groupCardMeta.appendChild(groupCardMemberCount);

        //Last message date
        let groupCardLatestMessageDateContainer = document.createElement('div');
        groupCardLatestMessageDateContainer.classList.add('group-card-latest-message-date-container');

        let groupCardLatestMessageDate = document.createElement('span');
        groupCardLatestMessageDate.classList.add('group-card-latest-message-date');
        groupCardLatestMessageDate.innerHTML = CommonHelper.compactTimeAgo(maxMessageCreatedAt?.getTime() ?? 0);

        groupCardLatestMessageDateContainer.appendChild(groupCardLatestMessageDate);

        groupCardData.appendChild(groupCardMeta);

        groupCardData.appendChild(groupCardLatestMessageDateContainer);

        groupContainer.appendChild(groupCardData);

        groupLink.appendChild(groupContainer);

        return groupLink;
    }

    groupSidebarLastMessageBody(message) {

        let groupCardLatestMessage = document.createElement('span');
        groupCardLatestMessage.classList.add('group-user-event');

        if(message == undefined || message == null) {

            return groupCardLatestMessage;
        }

        if(message.type == 1) {

            if(message.clean_content == '' && message.files != undefined && message.files.length > 0) {
                let file = message.files[0];

                if(file.ext == 'jpg' || file.ext == 'jpeg' || file.ext == 'png' || file.ext == 'gif') {

                    let img = document.createElement('img');
                    img.classList.add('group-sidebar-message-file-img');
                    img.src = CommonHelper.getImagePreviewUrl(file.id);

                    groupCardLatestMessage.appendChild(img);

                } else {

                    let faFileIcon = document.createElement('i');
                    faFileIcon.classList.add('far');
                    faFileIcon.classList.add('fa-file');
                    groupCardLatestMessage.appendChild(faFileIcon);

                    let fileName = document.createElement('span');
                    fileName.innerHTML = '< File attachment >';
                    groupCardLatestMessage.appendChild(fileName);
                }
            } else {

                groupCardLatestMessage.innerHTML = message.clean_content.substr(0, 25) + '...';
            }
        } else if(message.type > 1 && message.type < 5) {

            let faEventIcon = document.createElement('i');
            faEventIcon.classList.add('fas');            

            if(message.type == 2) {

                faEventIcon.classList.add('fa-sign-in');
                groupCardLatestMessage.appendChild(faEventIcon);
                groupCardLatestMessage.innerHTML += ' ' + (message.author.name) + ' has Entered the group';
            } else if(message.type == 3) {

                faEventIcon.classList.add('fa-sign-out');
                groupCardLatestMessage.appendChild(faEventIcon);
                groupCardLatestMessage.innerHTML += ' ' + (message.author.name) + ' has left the group';
            } else if(message.type == 4) {

                faEventIcon.classList.add('fa-ban');
                groupCardLatestMessage.appendChild(faEventIcon);
                groupCardLatestMessage.innerHTML += ' ' + (message.author.name) + ' has been banned from the group';
            }
            
        }

        return groupCardLatestMessage;
    }

    groupInsertUserSeenItem(user, seenAt) {

        let messageReadByUser = document.createElement('span');
        messageReadByUser.classList.add('message-read-by-user');
        messageReadByUser.setAttribute('data-id', user.id);

        /**
         * Profile Picture
         */
        let profilePictureHolder = document.createElement('div');
        profilePictureHolder.classList.add('profile-picture-holder');
        profilePictureHolder.classList.add('group-seen-by-profile-picture-holder');
        profilePictureHolder.setAttribute('data-user-id', user.id);
        
        if(user.profile_picture != null) {

            let messageProfilePictureImage = document.createElement('img');
            messageProfilePictureImage.src = CommonHelper.getImagePreviewUrl(user.profile_picture.file_id);

            profilePictureHolder.appendChild(messageProfilePictureImage);

            if(user.profile_picture.border != null){

                let profilePictureBorder = document.createElement('div');
                profilePictureBorder.classList.add('profile-picture-border');
                profilePictureBorder.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(user.profile_picture.border.file_id) + ')';

                profilePictureHolder.appendChild(profilePictureBorder);
            }      
        }

        messageReadByUser.appendChild(profilePictureHolder);

        let usernameSpan = document.createElement('span');
        usernameSpan.classList.add('message-read-by-user-username');
        usernameSpan.setAttribute('data-user-id', user.id);
        usernameSpan.innerHTML = user.html_name ?? user.name;

        messageReadByUser.appendChild(usernameSpan);

        let SeenAtTextSpan = document.createElement('span');
        SeenAtTextSpan.innerHTML = ' seen at: ';

        messageReadByUser.appendChild(SeenAtTextSpan);

        let messageReadByUserTimestamp = document.createElement('span');
        messageReadByUserTimestamp.classList.add('message-read-by-user-timestamp');
        messageReadByUserTimestamp.innerHTML = seenAt;

        messageReadByUser.appendChild(messageReadByUserTimestamp);

        return messageReadByUser;
    }
}