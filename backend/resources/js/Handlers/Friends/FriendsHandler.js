import DOMHelper from "../../Helpers/DOMHelper";

export default class FriendsHandler {
    
    static sendFriendRequestByIdButton(friendId) {

        let addFriendButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'friend-add-button'],
        });

        let addFriendButtonIcon = DOMHelper.makeObject('i', {
            classes: ['fa', 'fa-user-plus']
        });

        let addFriendButtonText = DOMHelper.makeObject('span', {
            classes: ['friend-add-button-text'],
            innerHTML: 'Add Friend'
        });

        addFriendButton.addEventListener('click', () => {

            axios.post(window.hellmione.config.urls.user.sendFriendRequestById, {
                user_id: friendId
            }).then(response => {

                if(response.data.error === false){
                    
                    FriendsHandler.handleModals(friendId, 'add');
                }
            });
        });

        addFriendButton.appendChild(addFriendButtonIcon);
        addFriendButton.appendChild(addFriendButtonText);

        return addFriendButton;
    }

    static acceptFriendRequestButton(friendId) {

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

            let memberId = friendId;

            axios.post(window.hellmione.config.urls.user.acceptFriendRequest, {
                user_id: memberId
            }).then(response => {

                if(response.data.error === false){
                    
                    FriendsHandler.handleModals(friendId, 'accept');
                }
            });
        });

        return conversationButtonAccept;
    }

    static rejectFriendRequestButton(friendId) {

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

            let memberId = friendId;

            axios.post(window.hellmione.config.urls.user.declineFriendRequest, {
                user_id: memberId 
            }).then(response => {

                if(response.data.error === false){
                    
                    FriendsHandler.handleModals(friendId, 'decline');
                }
            });
        });

        return conversationButtonDecline;
    }

    static cancelFriendRequestButton(friendId) {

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

            let memberId = friendId;

            axios.post(window.hellmione.config.urls.user.cancelFriendRequest, {
                user_id: memberId 
            }).then(response => {

                if(response.data.error === false){
                    
                    FriendsHandler.handleModals(friendId, 'cancel');
                }
            });
        });

        return conversationButtonCancel;
    }

    static deleteFriendButton(friendId) {

        let deleteFriendButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'friend-remove-button'],
        });

        let deleteFriendButtonIcon = DOMHelper.makeObject('i', {
            classes: ['fa', 'fa-times']
        });

        let deleteFriendButtonText = DOMHelper.makeObject('span', {
            classes: ['friend-delete-button-text'],
            innerHTML: 'Unfriend'
        });

        deleteFriendButton.appendChild(deleteFriendButtonIcon);
        deleteFriendButton.appendChild(deleteFriendButtonText);

        deleteFriendButton.addEventListener('click', (e) => {
            e.preventDefault();

            if(!confirm('Are you sure you want to remove this friend?')) {
                return;
            }

            axios.post(window.hellmione.config.urls.user.removeFriend, {
                user_id: friendId
            }).then(response => {

                if(response.data.error === false){
                    
                    FriendsHandler.handleModals(friendId, 'remove');
                }
            });
        });

        return deleteFriendButton;
    }

    static handleModals(friendId, buttonType = '') {

        let friendContainer = document.querySelector('.window-friend-container[data-user-id="' + friendId + '"]');

        if(friendContainer != null){
            friendContainer.remove();
        }

        let profile = document.querySelector('.profile-modal[data-user-id="' + friendId + '"]');

        if(profile != null){
            let friendButtonsContainer = profile.querySelector('.friend-buttons-container') ;

            if(friendButtonsContainer != null){

                friendButtonsContainer.innerHTML = '';

                if(buttonType == 'add') {

                    let cancelFriendButton = FriendsHandler.cancelFriendRequestButton(friendId);

                    friendButtonsContainer.appendChild(cancelFriendButton);

                } else if(buttonType == 'remove') {

                    let addFriendButton = FriendsHandler.sendFriendRequestByIdButton(friendId);

                    friendButtonsContainer.appendChild(addFriendButton);
                } else if(buttonType == 'accept') {

                    let deleteFriendButton = FriendsHandler.deleteFriendButton(friendId);

                    friendButtonsContainer.appendChild(deleteFriendButton);
                } else if(buttonType == 'decline') {

                    let addFriendButton = FriendsHandler.sendFriendRequestByIdButton(friendId);

                    friendButtonsContainer.appendChild(addFriendButton);
                } else if(buttonType == 'cancel') {

                    let addFriendButton = FriendsHandler.sendFriendRequestByIdButton(friendId);

                    friendButtonsContainer.appendChild(addFriendButton);
                }
            }
        }

        FriendsHandler.handleRequestCounter();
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