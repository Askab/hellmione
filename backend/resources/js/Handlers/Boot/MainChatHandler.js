import CommonHelper from "../../Helpers/CommonHelper";
import DOMHelper from "../../Helpers/DOMHelper";
import ProfileHandler from "../Profile/ProfileHandler";

import { Fancybox } from "@fancyapps/ui/dist/fancybox/";

export default class MainChatHandler {

    homeRightContainer = null;

    onlyGroupChatActionButtonIds = [
        'current-group-add-button',
        'current-group-remove-button',
        'current-group-leave-button',
        'current-group-edit-button'
    ];

    constructor() {
        this.homeRightContainer = document.querySelector('.home-right-container');
    }

    init(currentGroup, groupCallList) {

        if(currentGroup.otherUser == undefined){
            currentGroup.otherUser = currentGroup.members.filter(user => user.id != window.currentUser.id)[0];
        }

        let callBar = document.querySelector('.call-bar');
        let homeRightContainer = document.querySelector('.home-right-container');
        let groupContentContentContainer = document.querySelector('.group-content-content-container');
        let streamVideoElement = document.querySelector('.remote-screen-viewport');
        let videoStreamContainer = document.querySelector('.stream-video-container');
        let screenSharingButton = document.querySelector('.call-bar-screen-sharing-button');

        if(groupCallList.length > 0 && groupCallList.includes(window.currentUser.id)){
            //window.voiceRoom = new VoiceRoom(currentGroup.id, window.currentUser.id);

            let callInfo = document.querySelector('.call-bar');
            callInfo.style.display = 'flex';

            /**
             * Screen sharing handling
             */
            console.log('Screen sharing handling: ', window.hellmione.screenSharing.groupId, currentGroup.id);
            if(window.hellmione.screenSharing.groupId == currentGroup.id){
                
                if(videoStreamContainer != null){
                    //videoStreamContainer.style.display = 'flex';

                    if(homeRightContainer){
                        homeRightContainer.insertBefore(videoStreamContainer, groupContentContentContainer);
                    }
                } else if(streamVideoElement != null){
                    streamVideoElement.style.display = 'flex';
                }

                if(screenSharingButton != null){
                    screenSharingButton.style.display = 'flex';
                }
            } else {
                
                if(videoStreamContainer != null){
                    //videoStreamContainer.style.display = 'none';
                    if(callBar){
                        callBar.prepend(videoStreamContainer);
                    }
                } else if(streamVideoElement != null){
                    streamVideoElement.style.display = 'none';
                }

                if(screenSharingButton != null){
                    screenSharingButton.style.display = 'none';
                }
            }
            

        } else {
            
            if(videoStreamContainer != null){
                //videoStreamContainer.style.display = 'none';
                if(callBar){
                    callBar.prepend(videoStreamContainer);
                }
            } else if(streamVideoElement != null){
                streamVideoElement.style.display = 'none';
            }

            if(screenSharingButton != null){
                screenSharingButton.style.display = 'none';
            }
        }

        let groupHeaderProfilePictureHolder = this.homeRightContainer.querySelector('.group-header-profile-picture-holder');

        //Profile picture Fancybox click event
        groupHeaderProfilePictureHolder.addEventListener('click', () => {
            Fancybox.show([
                {
                    src: CommonHelper.getImagePreviewUrl(currentGroup.display_profile_picture.file_id),
                }
            ]);
        });
        
        if(currentGroup.type == 2){
            groupHeaderProfilePictureHolder.setAttribute('data-group-id', currentGroup.id);
        } else {
            groupHeaderProfilePictureHolder.setAttribute('data-user-id', currentGroup.otherUser.id);
        }

        let profileImg = groupHeaderProfilePictureHolder.querySelector('img');

        profileImg.src = CommonHelper.getImagePreviewUrl(currentGroup.display_profile_picture.file_id);

        let profilePictureBorder = groupHeaderProfilePictureHolder.querySelector('.profile-picture-border');

        if(currentGroup.display_profile_picture.border != null){

            profilePictureBorder.style.backgroundImage = `url('${CommonHelper.getImagePreviewUrl(currentGroup.display_profile_picture.border.file_id)}')`;
        } else {
            profilePictureBorder.style.backgroundImage = '';
        }

        //Name
        let currentGroupName = this.homeRightContainer.querySelector('.current-group-name');
        let currentGroupTitle = this.homeRightContainer.querySelector('.current-group-title');

        currentGroupName.innerHTML = currentGroup.display_name;

        if(currentGroup.type == 2){
            currentGroupName.setAttribute('data-group-id', currentGroup.id);
            currentGroupName.removeAttribute('data-user-id');
        } else {
            currentGroupName.setAttribute('data-user-id', currentGroup.otherUser.id);
            currentGroupName.removeAttribute('data-group-id');
        }

        //Title
        currentGroupTitle.innerHTML = '';

        if(currentGroup.type == 2){
            currentGroupTitle.setAttribute('data-group-id', currentGroup.id);
        } else {
            currentGroupTitle.setAttribute('data-user-id', currentGroup.otherUser.id);
        }


        if(currentGroup.display_title != null && currentGroup.display_title != undefined && currentGroup.display_title != ''){
           
            //Title text
            let titleText = DOMHelper.makeObject('span', {
                innerHTML: currentGroup.display_title
            });

            if(currentGroup.isGroupChat){
                titleText.classList.add('group-card-title');
            } else {
                titleText.classList.add('message-title');
            }

            let LeftGroupCardTitleBracket = null;
            let RightGroupCardTitleBracket = null;

            if(currentGroup.isGroupChat){

                LeftGroupCardTitleBracket = DOMHelper.makeObject('span', {
                    classes: ['group-card-title-bracket'],
                    innerHTML: '<'
                });

                RightGroupCardTitleBracket = DOMHelper.makeObject('span', {
                    classes: ['group-card-title-bracket'],
                    innerHTML: '>'
                });
            } else {

                LeftGroupCardTitleBracket = DOMHelper.makeObject('span', {
                    classes: ['user-title-bracket'],
                    innerHTML: '['
                });

                RightGroupCardTitleBracket = DOMHelper.makeObject('span', {
                    classes: ['user-title-bracket'],
                    innerHTML: ']'
                });
            }

            currentGroupTitle.appendChild(LeftGroupCardTitleBracket);
            currentGroupTitle.appendChild(titleText);
            currentGroupTitle.appendChild(RightGroupCardTitleBracket);
        }

        //Call button
        let currentGroupCallButton = this.homeRightContainer.querySelector('#current-group-call-button');

        if(groupCallList.length > 0 && groupCallList.includes(window.currentUser.id) != false){
            currentGroupCallButton.classList.add('in-a-call');
            currentGroupCallButton.querySelector('i').classList.remove('fa-phone');
            currentGroupCallButton.querySelector('i').classList.add('fa-phone-slash');

            if(screenSharingButton != null){
                screenSharingButton.style.display = 'block';
            }
        } else {
            currentGroupCallButton.classList.remove('in-a-call');
            currentGroupCallButton.querySelector('i').classList.remove('fa-phone-slash');
            currentGroupCallButton.querySelector('i').classList.add('fa-phone');

            if(screenSharingButton != null){
                screenSharingButton.style.display = 'none';
            }
        }

        //Action buttons
        let groupHeaderActionButtons = this.homeRightContainer.querySelectorAll('.current-group-action-button');
        
        groupHeaderActionButtons.forEach(button => {

            button.setAttribute('data-id', currentGroup.id);

            if(this.onlyGroupChatActionButtonIds.includes(button.id) && currentGroup.type == 1){
                button.style.display = 'none';
            } else if(this.onlyGroupChatActionButtonIds.includes(button.id) && currentGroup.type == 2) {
                button.style.display = 'block';
            }
        });

        //Init "Seen by"
        this.initSeenData(currentGroup.read_by_users);

        //Init form
        this.initForm(currentGroup);
    }

    initSeenData(readByUsers) {

        let messageReadByUsersContainer = this.homeRightContainer.querySelector('.message-read-by-users-container');

        if(messageReadByUsersContainer == null){

            messageReadByUsersContainer = DOMHelper.makeObject('div', {
                class: ['message-read-by-users-container']
            });

            this.homeRightContainer.querySelector('.message-list-container').appendChild(messageReadByUsersContainer);
        }

        messageReadByUsersContainer.innerHTML = '';

        Object.keys(readByUsers).forEach(memberKey => {

            let member = readByUsers[memberKey];

            let messageReadByUser = DOMHelper.makeObject('span', {
                classes: ['message-read-by-user'],
                data: {
                    'id': member.id
                }
            });

            messageReadByUser.addEventListener('click', (event) => {
                let profileHandler = new ProfileHandler();
                profileHandler.loadProfile(member.id);    
            });

            let seenProfilePictureHolder = DOMHelper.makeObject('div', {
                classes: ['profile-picture-holder', 'seen-profile-picture-holder'],
                data: {
                    'user-id': member.id
                }
            });

            let seenProfilePictureImg = DOMHelper.makeObject('img', {
                src: CommonHelper.getImagePreviewUrl(member.profile_picture.file_id)
            });

            let profilePictureBorder = DOMHelper.makeObject('div', {
                classes: ['profile-picture-border'],
               style: "background-image: url(" + CommonHelper.getImagePreviewUrl(member.profile_picture.border?.file_id ?? 0) + ");"
            });

            seenProfilePictureHolder.appendChild(seenProfilePictureImg);
            seenProfilePictureHolder.appendChild(profilePictureBorder);

            messageReadByUser.appendChild(seenProfilePictureHolder);


            let messageReadByUserUsername = DOMHelper.makeObject('span', {
                classes: ['message-read-by-user-username'],
                data: {
                    'user-id': member.id
                },
                innerHTML: member.html_name ?? member.name
            });

            let seenAtSpan = DOMHelper.makeObject('span', {
                innerHTML: ' <i class="fas fa-eye"></i>'
            });

            let messageReadByUserTimestamp = DOMHelper.makeObject('span', {
                classes: ['message-read-by-user-timestamp']
            });

            let createdAt = new Date(member.pivot.last_read_at);
            messageReadByUserTimestamp.innerHTML = createdAt.toLocaleString();

            messageReadByUser.appendChild(messageReadByUserUsername);
            messageReadByUser.appendChild(seenAtSpan);
            messageReadByUser.appendChild(messageReadByUserTimestamp);

            messageReadByUsersContainer.appendChild(messageReadByUser);
        });
    }

    initForm(currentGroup) {

        let messageInputContainer = this.homeRightContainer.querySelector('.message-input-container');

        messageInputContainer.querySelector('form').action = window.hellmione.config.urls.message.create;

        let hiddenGroupIdInput = messageInputContainer.querySelector('input[name="group_id"]');
        hiddenGroupIdInput.value = currentGroup.id;
    }
}