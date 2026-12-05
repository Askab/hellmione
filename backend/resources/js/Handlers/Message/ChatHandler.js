import Modal from '/resources/js/Templates/Modal.js';
import MessageBlock from '/resources/js/Templates/Messages/MessageBlock.js';
import RefreshHandler from '/resources/js/Handlers/Refresh/RefreshHandler.js';
import DOMHelper from '../../Helpers/DOMHelper';
import ScrollHandler from './ScrollHandler';
import ReactionHandler from './ReactionHandler';
import GifHandler from './GifHandler.js';
import GroupHandler from '../Group/GroupHandler';
import FileInit from '../File/FileInit';
import VoiceRoom from '../../VoiceRoom.js';
import axios from 'axios';
import CommonHelper from '../../Helpers/CommonHelper.js';
import Window from '/resources/js/UI/Window/Common/Window.js';

export default class ChatHandler {

    form;
    config = {};

    messageBlock = new MessageBlock();
    reactionHandler = null;

    constructor(form, config) {
        this.form = form;
        this.config = config;
        this.reactionHandler = new ReactionHandler(config);
    }

    init() {

        /**
         * Init message load
         */
        let scrollHandler = new ScrollHandler(this.config);
        scrollHandler.initScroll();

        this.initSeenAt();

        /**
         * Init group
         */
        GroupHandler.initGroupActionButtons();
        GroupHandler.initGroupMessageSearch();

        /**
         * Init message reaction
         */
        this.reactionHandler.initReactions();

        document.querySelectorAll('.message-reaction').forEach(reaction => {
            this.reactionHandler.assignReactionInfoEvents(reaction);
        });

        /**
         * Init GIF handling
         */
       let gifHandler = new GifHandler();
       gifHandler.init();

        /**
         * Load the freshest messages
		 * +10000000 is the VPS time fix... Miserable...
         */
        scrollHandler.loadMessages((Math.round(new Date().getTime() / 1000)+10000000), true);

        setTimeout(() => {
            DOMHelper.scrollToBottom('.message-list-container');
        }, 200);

        this.form.addEventListener('submit', event => {
            event.preventDefault();
        });

        /**
         * Init message send
         */
        this.form.querySelector('#message-submit').addEventListener('click', event => {

            event.preventDefault();

            let contentField = this.form.querySelector( '#message' );

            if(window.editor !== null && window.editor !== undefined 
                && contentField !== null && contentField !== undefined 
                && window.editor.getData() !== ""){
                    
                contentField.value = window.editor.getData();
            }

            if(this.form.querySelector('input[name="files[]"]') == null)
            {
                if(contentField.value.length == 0){
                    console.log('Empty message');
                    return;
                }
            }

            axios
            .post(this.form.action, new FormData(this.form))
            .then(response => {
                this.form.reset();

                // If its a reply
                let replyToId = this.form.querySelector('input[name="reply_to_id"]');
                if(replyToId !== null)
                {
                    this.form.parentNode.querySelector('.message-input-reply-to-container').remove();
                    document.querySelector('.message-replying').classList.remove('message-replying');
                    replyToId.remove();
                }

                // If its an edit
                let isThisAnEdit = false;
                let editContainer = this.form.parentNode.querySelector('.message-input-edit-container');
                if(editContainer !== null)
                {
                    isThisAnEdit = true;
                    this.form.parentNode.querySelector('.message-input-edit-container').remove();
                    document.querySelector('.message-editing').classList.remove('message-editing');
                    this.form.querySelector('input[name="id"]').remove();
                    this.form.action = this.config.urls.create;
                }

                //If it has files
                let filesContainer = this.form.parentNode.querySelector('.file-preview-container');
                if(filesContainer !== null)
                {
                    filesContainer.remove();

                    let fileInputs = this.form.querySelectorAll('input[name="files[]"]');
                    fileInputs.forEach(fileInput => {
                        fileInput.remove();
                    });
                }

                let seenByContainer = this.config.container.querySelector('.message-read-by-users-container');

                if(seenByContainer !== null)
                {
                    seenByContainer.remove();
                }

                //Remove mention inputs
                this.form.querySelectorAll('input[name="mentions[]"]').forEach(mentionInput => {
                    mentionInput.remove();
                });

                window.editor.setData('');

                if(isThisAnEdit){
                    return;
                }

                /*let refreshHandler = new RefreshHandler();

                refreshHandler.refreshGroupSidebarLatestMessage(response.data.data, this.config.urls.group);

                this.config.container.appendChild(this.messageBlock.content(
                    response.data.data, 
                    this.config.currentUser
                ));*/

                DOMHelper.scrollToBottom('.message-list-container');
            })
            .catch(error => {

                console.log(error);

                let errorH2 = document.createElement('h2');

                let errorMessage = error.response.data.message;
                if(errorMessage == null){
                    errorMessage = 'Something went wrong';
                }

                errorH2.textContent = errorMessage;

                let windowModal = new Window({
                    title: 'Error',
                    content: errorH2,
                    footer: '',
                    id: 'message-send-error-modal',
                    class: 'message-send-error-modal',
                    type: 'error'
                });

                windowModal.open();
            });
        });

        /**
         * Init "User is typing" event
         */
        this.initTypingEvent();

        /**
         * Reply load handle
         */
        document.querySelectorAll('.message-reply-container').forEach(messageReplyContainer => {

            scrollHandler.initScrollToSpecificMessage(messageReplyContainer);
        });

        /**
         * Init file upload
         */
        new FileInit(document.querySelector('.home-right-container')).init();

        /**
         * Init voice call
         */
        let callButton = document.querySelector('#current-group-call-button');
         let callInfo = document.querySelector('.call-bar');

        window.addEventListener('beforeunload', () => {
            
            // Értesítjük a többieket, hogy lecsatlakoztunk
            axios.post(window.hellmione.config.urls.call.leave, {
                group_id: callButton.dataset.id
            });
        });

        let leaveCallEvent = () => {
            callInfo.style.display = 'none';

            window.voiceRoom.leaveRoom();

            setTimeout(() => {
                window.voiceRoom = null;
            }, 100);

            callButton.classList.remove('in-a-call');
            callButton.querySelector('i').classList.remove('fa-phone-slash');
            callButton.querySelector('i').classList.add('fa-phone');
        };

        callButton.addEventListener('click', async (e) => {
            e.preventDefault();

            let IsInACall = callButton.classList.contains('in-a-call');
           

            if(IsInACall){
                leaveCallEvent();
                let screenShareButton = document.querySelector('.call-bar-screen-sharing-button');

                if(screenShareButton !== null){
                    screenShareButton.remove();
                }

            } else {
                window.voiceRoom = new VoiceRoom(callButton.dataset.id, window.currentUser.id);
                callInfo.style.display = 'flex';

                callButton.classList.add('in-a-call');
                callButton.querySelector('i').classList.remove('fa-phone');
                callButton.querySelector('i').classList.add('fa-phone-slash');

                //Screen sharing
                let callButtonParent = callButton.parentNode;

                if(callButtonParent.querySelector('.call-bar-screen-sharing-button') !== null){
                    callButtonParent.querySelector('.call-bar-screen-sharing-button').remove();
                }

                let screenSharingButton = document.createElement('button');
                screenSharingButton.classList.add('call-bar-screen-sharing-button');
                screenSharingButton.classList.add('current-group-action-button');
                screenSharingButton.innerHTML = '<i class="fas fa-desktop"></i>';

                screenSharingButton.addEventListener('click', () => {

                    console.log('IS SCREEN SHARING ACTIVE?' , screenSharingButton.classList.contains('screen-sharing-active'));

                    if(screenSharingButton.classList.contains('screen-sharing-active')){
                        window.voiceRoom.stopScreenShare();
                        window.hellmione.screenSharing.groupId = 0;
                        screenSharingButton.classList.remove('screen-sharing-active');
                        screenSharingButton.querySelector('i').classList.remove('fa-stop');
                        screenSharingButton.querySelector('i').classList.add('fa-desktop');
                        screenSharingButton.style.color = 'black';
                        return;
                    } else {
                        window.voiceRoom.startScreenShare();
                        window.hellmione.screenSharing.groupId = window.currentGroup.id;
                        screenSharingButton.classList.add('screen-sharing-active');
                        screenSharingButton.querySelector('i').classList.remove('fa-desktop');
                        screenSharingButton.querySelector('i').classList.add('fa-stop');
                        screenSharingButton.style.color = 'red';
                        return;
                    }
                    
                });
                
                callButtonParent.insertBefore(screenSharingButton, callButton.nextSibling);

                ChatHandler.refreshCallBarInfo(window.currentGroup);
            }
        });

        let callBarEndCallButton = document.querySelector('#call-bar-end-call-button');

        callBarEndCallButton.addEventListener('click', () => {
            leaveCallEvent();
        });
    }

    initSeenAt() {

        if(window.currentGroup == null){
            return;
        }

        document.addEventListener('visibilitychange', () => {

            if (document.visibilityState === 'visible') {

                if (window.currentGroup.hasUnseenMessages) {
                    //axios.get(window.hellmione.config.urls.message.seenNow.replace(0, window.currentGroup.id));
                    axios.post(window.hellmione.config.urls.message.seenNow, {group_id: window.currentGroup.id});
                }
            }
        });
    }

    initTypingEvent() {

        let typing = false;
        let typingTimer;

        let messageInput = document.querySelector('.ck-editor__editable');

        messageInput.addEventListener('keydown', () => {
            clearTimeout(typingTimer);
            typing = true;
            typingTimer = setTimeout(() => {
                typing = false;
            }, 1000);
        });

        messageInput.addEventListener('keyup', () => {
            clearTimeout(typingTimer);
            typing = false;
        });

        setInterval(() => {
            if (typing) {
                axios.post(window.hellmione.config.urls.message.typing, {
                    group_id: window.currentGroup.id
                });
            }
        }, 1000);
    }

    static refreshCallBarInfo(callGroup){

        //Group info
        let groupInfo = document.querySelector('.call-bar-group-info');
        groupInfo.querySelector('.call-bar-group-profile-picture-holder img').src = CommonHelper.getImagePreviewUrl(callGroup.display_profile_picture.file_id);

        if(callGroup.type == 2){
            groupInfo.querySelector('.call-bar-group-profile-picture-holder').setAttribute('data-group-id', callGroup.id);
        } else {
            groupInfo.querySelector('.call-bar-group-profile-picture-holder').setAttribute('data-user-id', callGroup.members.filter(user => user.id != window.currentUser.id)[0].id);
        }

        if(callGroup.display_profile_picture.border != null){
            let profilePictureBorder = groupInfo.querySelector('.call-bar-group-profile-picture-holder .profile-picture-border');
            profilePictureBorder.style.backgroundImage = `url('${CommonHelper.getImagePreviewUrl(callGroup.display_profile_picture.border.file_id)}')`;
        }

        groupInfo.querySelector('.call-bar-group-name').innerHTML = callGroup.display_name;
    }
}