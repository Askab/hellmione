import axios from "axios";
import DOMHelper from "../../../../Helpers/DOMHelper";
import CommonHelper from "../../../../Helpers/CommonHelper";
import GroupMemberListHandler from "../../../../Handlers/Boot/GroupMemberListHandler";
import GroupEventHandler from "../../../../Handlers/Group/GroupEventHandler";
import MainChatHandler from "../../../../Handlers/Boot/MainChatHandler";
import MainHandler from "../../../../Handlers/Message/MainHandler";
import ScrollHandler from "../../../../Handlers/Message/ScrollHandler";

export default class WindowFriends {

    static build(friends, inputType = 'button'){

        let container = DOMHelper.makeObject('div', {
            classes: ['window-friends-container']
        });

        friends.forEach(friend => {

            let friendContainer = DOMHelper.makeObject('div', {
                classes: ['window-friend-container'],
                data: {
                    'user-id': friend.id
                }
            });

            let profilePictureHolder = DOMHelper.makeObject('div', {
                classes: ['profile-picture-holder', 'window-friend-profile-picture-holder'],
            });

            let profilePicture = DOMHelper.makeObject('img', {
                src: CommonHelper.getImagePreviewUrl(friend.profile_picture.file_id)
            });

            if(friend.profile_picture.border != null){

                let profilePictureBorder = DOMHelper.makeObject('div', {
                    classes: ['profile-picture-border'],
                    style: "background-image: url('" + CommonHelper.getImagePreviewUrl(friend.profile_picture.border.file_id) + "')"
                });

                profilePictureHolder.appendChild(profilePictureBorder);
            }

            profilePictureHolder.appendChild(profilePicture);

            let dataContainer = DOMHelper.makeObject('div', {
                classes: ['data-container']
            });

            let headerContainer = DOMHelper.makeObject('div', {
                classes: ['header-container']
            });

            let friendName = DOMHelper.makeObject('span', {
                classes: ['friend-name'],
                innerHTML: friend.html_name ?? friend.name
            });

            let friendTitleBracketLeft = DOMHelper.makeObject('span', {
                classes: ['user-title-bracket'],
                innerHTML: '['
            });

            let friendTitle = DOMHelper.makeObject('span', {
                classes: ['friend-title'],
                innerHTML: friend.title
            });

            let friendTitleBracketRight = DOMHelper.makeObject('span', {
                classes: ['user-title-bracket'],
                innerHTML: ']'
            });
            

            let friendStatusContainer = DOMHelper.makeObject('div', {
                classes: ['friend-status-container']
            });

            let friendStatusImg = DOMHelper.makeObject('img', {
                src: CommonHelper.getImagePreviewUrl(friend.status.file_id)
            });

            friendStatusContainer.appendChild(friendStatusImg);

            headerContainer.appendChild(friendStatusContainer);
            headerContainer.appendChild(friendName);
            headerContainer.appendChild(friendTitleBracketLeft);
            headerContainer.appendChild(friendTitle);
            headerContainer.appendChild(friendTitleBracketRight);

            dataContainer.appendChild(headerContainer);

            let friendStatusTextContainer = DOMHelper.makeObject('span', {
                classes: ['friend-status-text-container'],
            });

            let friendStatusText = DOMHelper.makeObject('span', {
                classes: ['friend-status-text'],
                innerHTML: friend.status_text
            });
            
            friendStatusTextContainer.appendChild(friendStatusText);

            dataContainer.appendChild(friendStatusTextContainer);

            let actionButtonsContainer = DOMHelper.makeObject('div', {
                classes: ['action-buttons-container']
            });

            friendContainer.appendChild(profilePictureHolder);
            friendContainer.appendChild(dataContainer);

            if(inputType == 'button'){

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

                    let memberId = friendContainer.getAttribute('data-user-id');

                    axios.post(window.hellmione.config.urls.group.getCreateConversation, {
                        member_id: [ memberId ]
                    }).then(response => {

                        GroupEventHandler.loadGroup(response.data.data.group, response.data.data.users_in_call, true);

                        //Close the window
                        setTimeout(() => {
                            document.querySelector('#friends-modal').remove();
                            document.querySelector('.blurred-window-background').remove();
                        }, 100);
                    });

                });

                actionButtonsContainer.appendChild(conversationButton);
                friendContainer.appendChild(actionButtonsContainer);

                /**
                 * Remove friend
                 */
                let removeFriendButton = DOMHelper.makeObject('button', {
                    classes: ['btn-hellmione', 'friend-remove-button'],
                });

                let removeFriendButtonIcon = DOMHelper.makeObject('i', {
                    classes: ['fas', 'fa-user-times']
                });

                let removeFriendButtonText = DOMHelper.makeObject('span', {
                    classes: ['friend-remove-button-text'],
                    innerHTML: ''
                });

                removeFriendButton.appendChild(removeFriendButtonIcon);
                removeFriendButton.appendChild(removeFriendButtonText);

                removeFriendButton.addEventListener('click', (e) => {
                    e.preventDefault();

                    if(!confirm('Are you sure you want to remove this friend?')) {
                        return;
                    }

                    let memberId = friendContainer.getAttribute('data-user-id');

                    axios.post(window.hellmione.config.urls.user.removeFriend, {
                        user_id: memberId
                    }).then(response => {

                        friendContainer.remove();
                    });
                });

                actionButtonsContainer.appendChild(removeFriendButton);

            } else if(inputType == 'checkbox'){

                let friendCheckbox = DOMHelper.makeObject('input', {
                    type: 'checkbox',
                    name: 'member_id[]',
                    value: friend.id
                });

                actionButtonsContainer.appendChild(friendCheckbox);
                friendContainer.appendChild(actionButtonsContainer);
            }

            container.appendChild(friendContainer);
        });

        return container;
    }

}