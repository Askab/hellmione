import axios from "axios";
import DOMHelper from "../../../../Helpers/DOMHelper";
import CommonHelper from "../../../../Helpers/CommonHelper";

export default class WindowPendingFriends {

    static build(friends){

        let container = DOMHelper.makeObject('div', {
            classes: ['window-friends-container']
        });

        /**
         * Add friend: Email input
         */
        let addFriendContainer = DOMHelper.makeObject('div', {
            classes: ['add-friend-container']
        });

        let addFriendInput = DOMHelper.makeObject('input', {
            classes: ['add-friend-input', 'hellmione-generic-form-input'],
            type: 'email',
            placeholder: 'Email address'
        });

        let sendFriendRequestButton = DOMHelper.makeObject('button', {
            classes: ['send-friend-request-button', 'btn-hellmione'],
            innerHTML: 'Send request'
        });

        sendFriendRequestButton.addEventListener('click', () => {

            let email = addFriendInput.value;

            if(email != ''){

                axios
                    .post(window.hellmione.config.urls.user.sendFriendRequest, {
                        email: email
                    })
                    .then(response => {

                        if(response.data.error === true){

                            alert(response.data.message);
                        } else {

                            addFriendInput.value = '';
                            sendFriendRequestButton.innerHTML = 'Request sent!';

                            setTimeout(() => {
                                sendFriendRequestButton.innerHTML = 'Send request';
                            }, 3000);
                        }
                    })
                    .catch(error => {
                        console.error(error);
                    });
            }
        });

        addFriendContainer.appendChild(addFriendInput);
        addFriendContainer.appendChild(sendFriendRequestButton);

        container.appendChild(addFriendContainer);

        /**
         * Pending friends
         */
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

            headerContainer.appendChild(friendStatusContainer);
            headerContainer.appendChild(friendName);
            headerContainer.appendChild(friendTitleBracketLeft);
            headerContainer.appendChild(friendTitle);
            headerContainer.appendChild(friendTitleBracketRight);

            dataContainer.appendChild(headerContainer);

            let actionButtonsContainer = DOMHelper.makeObject('div', {
                classes: ['action-buttons-container']
            });

            friendContainer.appendChild(profilePictureHolder);
            friendContainer.appendChild(dataContainer);
            
            if(friend.pivot.requester_id != window.currentUser.id){

                /**
                * Accept friend request
                **/
                let conversationButtonAccept = DOMHelper.makeObject('button', {
                    classes: ['btn-hellmione', 'accept-friend-button'],
                });

                let conversationButtonAcceptIcon = DOMHelper.makeObject('i', {
                    classes: ['fas', 'fa-check']
                });

                let conversationButtonAcceptText = DOMHelper.makeObject('span', {
                    classes: ['friend-conversation-button-text'],
                    innerHTML: 'Accept'
                });

                conversationButtonAccept.appendChild(conversationButtonAcceptIcon);
                conversationButtonAccept.appendChild(conversationButtonAcceptText);

                conversationButtonAccept.addEventListener('click', (e) => {
                    e.preventDefault();

                    let memberId = friendContainer.getAttribute('data-user-id');

                    axios.post(window.hellmione.config.urls.user.acceptFriendRequest, {
                        user_id: memberId
                    }).then(response => {

                        if(response.data.error === false){

                            friendContainer.remove();
                            WindowPendingFriends.handleRequestCounter();
                        } else {

                            alert(response.data.message);
                        }
                    });

                });

                /**
                * Decline friend request
                **/
                let conversationButtonDecline = DOMHelper.makeObject('button', {
                    classes: ['btn-hellmione', 'decline-friend-button'],
                });

                let conversationButtonDeclineIcon = DOMHelper.makeObject('i', {
                    classes: ['fas', 'fa-times']
                });

                let conversationButtonDeclineText = DOMHelper.makeObject('span', {
                    classes: ['friend-conversation-button-text'],
                    innerHTML: 'Decline'
                });

                conversationButtonDecline.appendChild(conversationButtonDeclineIcon);
                conversationButtonDecline.appendChild(conversationButtonDeclineText);

                conversationButtonDecline.addEventListener('click', (e) => {
                    e.preventDefault();

                    let memberId = friendContainer.getAttribute('data-user-id');

                    axios.post(window.hellmione.config.urls.user.declineFriendRequest, {
                        user_id: memberId 
                    }).then(response => {

                        if(response.data.error === false){

                            friendContainer.remove();
                            WindowPendingFriends.handleRequestCounter();
                        } else {

                            alert(response.data.message);
                        }
                    });
                });

                actionButtonsContainer.appendChild(conversationButtonAccept);
                actionButtonsContainer.appendChild(conversationButtonDecline);
                friendContainer.appendChild(actionButtonsContainer);
            } else {

                /**
                * Cancel friend request
                **/
                let conversationButtonCancel = DOMHelper.makeObject('button', {
                    classes: ['btn-hellmione', 'cancel-friend-button'],
                });

                let conversationButtonCancelIcon = DOMHelper.makeObject('i', {
                    classes: ['fas', 'fa-times']
                });

                let conversationButtonCancelText = DOMHelper.makeObject('span', {
                    classes: ['friend-conversation-button-text'],
                    innerHTML: 'Cancel'
                });

                conversationButtonCancel.appendChild(conversationButtonCancelIcon);
                conversationButtonCancel.appendChild(conversationButtonCancelText);

                conversationButtonCancel.addEventListener('click', (e) => {
                    e.preventDefault();

                    let memberId = friendContainer.getAttribute('data-user-id');

                    axios.post(window.hellmione.config.urls.user.cancelFriendRequest, {
                        user_id: memberId 
                    }).then(response => {

                        if(response.data.error === false){

                            friendContainer.remove();
                        } else {

                            alert(response.data.message);
                        }
                    });
                });

                actionButtonsContainer.appendChild(conversationButtonCancel);
                friendContainer.appendChild(actionButtonsContainer);
            }

            container.appendChild(friendContainer);
        });

        return container;
    }

    static handleRequestCounter(){

        let badge = document.querySelector('.nav-badge-friend-request-count');

        if(badge == null || badge.innerHTML == '0') {
            return;
        }

        let count = parseInt(badge.innerHTML);

        if(count == 1) {
            badge.style.display = 'none';
            count = 0;
            badge.innerHTML = count;
        } else {
            badge.innerHTML = count - 1;
        }
    }
}