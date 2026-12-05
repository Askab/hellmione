import CommonHelper from "../../../../Helpers/CommonHelper";
import DOMHelper from "../../../../Helpers/DOMHelper";
import GroupEventHandler from "../../../../Handlers/Group/GroupEventHandler";
import FriendsHandler from "../../../../Handlers/Friends/FriendsHandler";

export default class WindowUserProfile {

    static build(data) {

        let profileContainer = DOMHelper.makeObject('div', {
            classes: ['profile-card-modal']
        });

        let bannerArea = DOMHelper.makeObject('div', {
            classes: ['banner-area']
        });

        let banner = DOMHelper.makeObject('img', {
            src: CommonHelper.getImagePreviewUrl(data.user.cover_picture?.file_id ?? 0),
            classes: ['banner']
        });

        bannerArea.appendChild(banner);

        //Avatar
        let profileAvatarWrapper = DOMHelper.makeObject('div', {
            classes: ['profile-avatar-wrapper-settings']
        });

        let profileAvatar = DOMHelper.makeObject('img', {
            src: CommonHelper.getImagePreviewUrl(data.user.profile_picture.file_id),
            classes: ['profile-avatar']
        });

        profileAvatarWrapper.appendChild(profileAvatar);

        let profileAvatarFrame = DOMHelper.makeObject('div', {
            classes: ['profile-avatar-frame', 'profile-avatar-frame-settings'],
            data: {
                'border-id': data.user.profile_picture.border?.file_id ?? 0
            },
            style: "background-image: url('" + CommonHelper.getImagePreviewUrl(data.user.profile_picture.border?.file_id ?? 0) + "')"
        });

        profileAvatarWrapper.appendChild(profileAvatarFrame);
        bannerArea.appendChild(profileAvatarWrapper);

        /*
        * profile-body
        */
        let profileBody = DOMHelper.makeObject('div', {
            classes: ['profile-body']
        });

        let headerInfo = DOMHelper.makeObject('div', {
            classes: ['header-info']
        });

        let nameContainer = DOMHelper.makeObject('div', {
            classes: ['name-container']
        });

        let statusContainer = DOMHelper.makeObject('div', {
            classes: ['status-container']
        });

        let statusImg = DOMHelper.makeObject('img', {
            src: CommonHelper.getImagePreviewUrl(data.user.status.file_id),
            classes: ['status-img']
        });

        statusContainer.appendChild(statusImg);
        nameContainer.appendChild(statusContainer);

        let username = DOMHelper.makeObject('div', {
            classes: ['name'],
            innerHTML: data.user.html_name ?? data.user.name
        });

        let title = DOMHelper.makeObject('span', {
            classes: ['title'],
            innerHTML: data.user.title
        });

        nameContainer.appendChild(username);
        headerInfo.appendChild(nameContainer);
        headerInfo.appendChild(title);

        /**
         * Action buttons
         */
        let actionButtons = DOMHelper.makeObject('div', {
            classes: ['action-buttons']
        });

        /**
         * Message button
         */
        if(window.currentUser.id !== data.user.id) {

            let conversationButton = DOMHelper.makeObject('button', {
                classes: ['btn-hellmione', 'friend-conversation-button'],
            });

            let conversationButtonIcon = DOMHelper.makeObject('i', {
                classes: ['fas', 'fa-comments']
            });

            let conversationButtonText = DOMHelper.makeObject('span', {
                classes: ['friend-conversation-button-text'],
                innerHTML: 'Message'
            });

            conversationButton.appendChild(conversationButtonIcon);
            conversationButton.appendChild(conversationButtonText);

            conversationButton.addEventListener('click', (e) => {
                e.preventDefault();

                let memberId = data.user.id;

                axios.post(window.hellmione.config.urls.group.getCreateConversation, {
                    member_id: [ memberId ]
                }).then(response => {

                    GroupEventHandler.loadGroup(response.data.data.group, response.data.data.users_in_call, true);
                });
            });

            actionButtons.appendChild(conversationButton);
        }

        /**
         * Friend action buttons
         */
        if(window.currentUser.id !== data.user.id) {
            let friendActionButtonContainer = WindowUserProfile.handleFriendActionButtons(data.friend_status, data.user.id);

            actionButtons.appendChild(friendActionButtonContainer);
        }

        /**
         * Scroll content
         */
        let scrollContent = DOMHelper.makeObject('div', {
            classes: ['scroll-content']
        });

        let bioBox = DOMHelper.makeObject('div', {
            classes: ['bio-box']
        });

        let bio = DOMHelper.makeObject('p', {
            classes: ['bio'],
            innerHTML: data.user.status_text
        });

        bioBox.appendChild(bio);
        scrollContent.appendChild(bioBox);

        /**
         * Date-box
         */
        let dateBox = DOMHelper.makeObject('div', {
            classes: ['date-box']
        });

        let dateSectionTitle = DOMHelper.makeObject('span', {
            classes: ['section-title'],
            innerHTML: 'Joined'
        });

        let joinedAt = new Date(data.user.created_at);

        let date = DOMHelper.makeObject('p', {
            classes: ['date'],
            innerHTML: joinedAt.toLocaleString()
        });

        dateBox.appendChild(dateSectionTitle);
        dateBox.appendChild(date);

        /*
        * Friends since date box
        */
       if(data.friend_status != null && data.friend_status.is_accepted){

           let friendsSinceSectionTitle = DOMHelper.makeObject('span', {
               classes: ['section-title'],
               innerHTML: 'Friends since'
           });

           let friendsSince = new Date(data.friend_status.updated_at);

           let friendsSinceDate = DOMHelper.makeObject('p', {
               classes: ['date'],
               innerHTML: friendsSince.toLocaleString()
           });

           dateBox.appendChild(friendsSinceSectionTitle);
           dateBox.appendChild(friendsSinceDate);
       }

        scrollContent.appendChild(dateBox);

        profileBody.appendChild(headerInfo);
        profileBody.appendChild(actionButtons);
        profileBody.appendChild(scrollContent);

        /**
         * Mutual Friends
         */
        let mutualFriendsContainer = WindowUserProfile.handleMutualElements(data.mutual_friends, true);

        if(mutualFriendsContainer != null){

            profileBody.appendChild(mutualFriendsContainer);
        }

        /**
         * Mutual Groups
         */
        let mutualGroupsContainer = WindowUserProfile.handleMutualElements(data.mutual_groups, false);

        if(mutualGroupsContainer != null){

            profileBody.appendChild(mutualGroupsContainer);
        }
        
        profileContainer.appendChild(bannerArea);
        profileContainer.appendChild(profileBody);

        return profileContainer;
    }

    static handleFriendActionButtons(friendData, userId) {

        console.log(friendData);

        let friendButtonsContainer = DOMHelper.makeObject('div', {
            classes: ['friend-buttons-container']
        });

        if(friendData == null || friendData == undefined){

            let addFriendButton = FriendsHandler.sendFriendRequestByIdButton(userId);

            friendButtonsContainer.appendChild(addFriendButton);

            return friendButtonsContainer;
        }

        if(friendData.is_accepted) {

            /**
            * Delete friend
            **/
            let deleteFriendButton = FriendsHandler.deleteFriendButton(userId);

            friendButtonsContainer.appendChild(deleteFriendButton);

            return friendButtonsContainer;

        } else {

            if(friendData.receiver_id == window.currentUser.id){

                /**
                * Accept friend request
                **/
                let conversationButtonAccept = FriendsHandler.acceptFriendRequestButton(userId);

                /**
                * Decline friend request
                **/
                let conversationButtonDecline = FriendsHandler.rejectFriendRequestButton(userId);

                friendButtonsContainer.appendChild(conversationButtonAccept);
                friendButtonsContainer.appendChild(conversationButtonDecline);

                return friendButtonsContainer;

            } else {
                
                /**
                * Cancel friend request
                **/
                let conversationButtonCancel = FriendsHandler.cancelFriendRequestButton(userId);

                friendButtonsContainer.appendChild(conversationButtonCancel);

                return friendButtonsContainer;
            }
        }
    }

    static handleMutualElements(mutualElements, areFriends = true) {

        if(mutualElements.length > 0) {

            let mutualElementsContainer = DOMHelper.makeObject('div', {
                classes: ['mutual-friends-container']
            });

            let mutualElementsTitle = DOMHelper.makeObject('span', {
                classes: ['section-title'],
                innerHTML: 'Mutual ' + (areFriends ? ' friends' : ' groups')
            });

            mutualElementsContainer.appendChild(mutualElementsTitle);

            let mutualElementsList = DOMHelper.makeObject('ul', {
                classes: ['mutual-friends-list']
            });

            for(let i = 0; i < mutualElements.length; i++) {

                let mutualElement = DOMHelper.makeObject('li', {
                    classes: ['mutual-friend']
                });

                let mutualElementContainer = DOMHelper.makeObject('div', {
                    classes: ['mutual-friend-container']
                });

                let mutualElementProfilePictureHolder = DOMHelper.makeObject('div', {
                    classes: ['profile-picture-holder', 'mutual-friend-profile-picture-holder']
                });

                let mutualElementProfilePicture = DOMHelper.makeObject('img', {
                    src: CommonHelper.getImagePreviewUrl(mutualElements[i].profile_picture?.file_id ?? mutualElements[i].display_profile_picture.file_id)
                });

                if(mutualElements[i].profile_picture != null && mutualElements[i].profile_picture.border != null) {

                    let mutualElementProfilePictureBorder = DOMHelper.makeObject('div', {
                        classes: ['profile-picture-border'],
                        style: "background-image: url('" + CommonHelper.getImagePreviewUrl(mutualElements[i].profile_picture.border.file_id) + "')"
                    });

                    mutualElementProfilePictureHolder.appendChild(mutualElementProfilePictureBorder);
                }

                mutualElementProfilePictureHolder.appendChild(mutualElementProfilePicture);
                mutualElementContainer.appendChild(mutualElementProfilePictureHolder);

                let mutualElementName = DOMHelper.makeObject('div', {
                    classes: ['mutual-friend-name'],
                    innerHTML: mutualElements[i].name
                });

                if(areFriends == false) {
                    mutualElementName.classList.add('group-card-name');
                }

                mutualElementContainer.appendChild(mutualElementName);

                mutualElement.appendChild(mutualElementContainer);
                mutualElementsList.appendChild(mutualElement);
            }

            mutualElementsContainer.appendChild(mutualElementsList);
            return mutualElementsContainer;
        }

        return null;
    }
}