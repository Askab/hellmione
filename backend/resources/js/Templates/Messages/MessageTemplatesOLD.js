import axios from 'axios';
import ContextMenu from '/resources/js/Handlers/ContextMenu/Chat/ContextMenu.js';
import ScrollHandler from '/resources/js/Handlers/Message/ScrollHandler.js';
import ProfileCardHandler from '/resources/js/Handlers/Message/ProfileCardHandler.js';
import CommonHelper from '../../Helpers/CommonHelper';
import DOMHelper from '../../Helpers/DOMHelper';

import { Fancybox } from "@fancyapps/ui/dist/fancybox/";
import "@fancyapps/ui/dist/fancybox/fancybox.css";

export default class MessageTemplates {

    /**
     * @type {ContextMenu}
     */
    contextMenu = null;

    imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'ico', 'jfif', 'svg'];

    previousMessageAuthorId = 0;

    constructor() {
        /**
         * @todo Refactor
         */
        this.contextMenu = new ContextMenu(document.querySelector('.context-menu'));
    }

    messageChatBlock(message, currentUser, isFromSearch = false, nextMessageAuthor = 0)
    {
        if(message == null) {
            return null;
        }

        let currentUserMentioned = (
            message != null &&
            message.mentions != null &&
            message.mentions.length > 0 && 
            message.mentions.filter(
                mention => mention.mentioned_user_id == window.currentUser.id
            ).length > 0
        );

        let messageContainer = document.createElement('div');
        messageContainer.classList.add('message-container');
        messageContainer.setAttribute('data-timestamp', message.created_unix_timestamp);
        messageContainer.setAttribute('data-id', message.id);
        messageContainer.setAttribute('data-type', message.type);
        messageContainer.setAttribute('data-user-id', message.author.id);

        let createdAt = new Date(message.created_at);
        messageContainer.title = createdAt.toLocaleString();

        if(isFromSearch == true){

            messageContainer.classList.add('message-from-search');
        }

        if(currentUserMentioned){
            messageContainer.classList.add('message-mentioned');
        }

        this.contextMenu.assignEvenTo(messageContainer);

        let messageReplyBlock = null;

        if(message.reply_to != null)
        {
            messageReplyBlock = this.replyToBlock(message.reply_to);
        }

        let messageBodyContainer = document.createElement('div');
        messageBodyContainer.classList.add('message-body-container');

        let messageProfilePicture = document.createElement('div');
        messageProfilePicture.classList.add('message-profile-picture');

        let messageDataContainer = document.createElement('div');
        messageDataContainer.classList.add('message-data-container');

        if(nextMessageAuthor != message.author.id)
        {
            //this.previousMessageAuthorId = message.author.id;

            /**
             * Profile Picture
             */
            let profilePictureHolder = document.createElement('div');
            profilePictureHolder.classList.add('profile-picture-holder');
            profilePictureHolder.classList.add('message-profile-picture-holder');
            profilePictureHolder.setAttribute('data-user-id', message.author.id);

            if(message.author.profile_picture != null){

                let messageProfilePictureImage = document.createElement('img');
                messageProfilePictureImage.classList.add('realtime-update-profile-picture');
                messageProfilePictureImage.src = CommonHelper.getImagePreviewUrl(message.author.profile_picture.file_id);

                profilePictureHolder.appendChild(messageProfilePictureImage);

                if(message.author.profile_picture.border != null){

                    let profilePictureBorder = document.createElement('div');
                    profilePictureBorder.classList.add('profile-picture-border');
                    profilePictureBorder.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(message.author.profile_picture.border.file_id) + ')';

                    profilePictureHolder.appendChild(profilePictureBorder);
                }
            }

            messageProfilePicture.appendChild(profilePictureHolder);

            /**
             * Data
             */
            let messageDataContainerHeader = document.createElement('div');
            messageDataContainerHeader.classList.add('message-data-header');

            //Status
            let messageAuthorStatusContainer = document.createElement('div');
            messageAuthorStatusContainer.classList.add('message-author-status-container');
            messageAuthorStatusContainer.title = message.author.status.name;

            let messageAuthorStatus = document.createElement('img');
            messageAuthorStatus.classList.add('message-author-status-img');
            messageAuthorStatus.classList.add('user-status-global');
            messageAuthorStatus.setAttribute('data-user-id', message.author.id);
            messageAuthorStatus.src = CommonHelper.getImagePreviewUrl(message.author.status.file_id);

            messageAuthorStatusContainer.appendChild(messageAuthorStatus);

            messageDataContainerHeader.appendChild(messageAuthorStatusContainer);

            //Username
            let messageUsername = document.createElement('span');
            messageUsername.classList.add('message-username');
            messageUsername.setAttribute('data-user-id', message.author.id);
            messageUsername.innerHTML = message.author.html_name ?? message.author.name;

            ProfileCardHandler.assignEventToUsernameElement(messageUsername, message.author);

            messageDataContainerHeader.appendChild(messageUsername);

            //Author title
            let messageTitle = document.createElement('span');

            if(message.author.title != null)
            {
                let titleContainerSpan = document.createElement('span');
                titleContainerSpan.classList.add('message-title-container');

                let userTitleBracketOpen = document.createElement('span');
                userTitleBracketOpen.classList.add('user-title-bracket');
                userTitleBracketOpen.innerHTML = ' [ ';

                messageTitle.classList.add('message-title');
                messageTitle.setAttribute('data-user-id', message.author.id);
                messageTitle.innerHTML = message.author.title;

                let userTitleBracketClose = document.createElement('span');
                userTitleBracketClose.classList.add('user-title-bracket');
                userTitleBracketClose.innerHTML = ' ]';

                titleContainerSpan.appendChild(userTitleBracketOpen);
                titleContainerSpan.appendChild(messageTitle);
                titleContainerSpan.appendChild(userTitleBracketClose);

                messageDataContainerHeader.appendChild(titleContainerSpan);
            }

            /**
             * Timestamp
             */
            let messageTimestamp = document.createElement('span');
            messageTimestamp.classList.add('message-timestamp');
            messageTimestamp.innerText = ' (' + createdAt.toLocaleString() + ')';

            messageDataContainerHeader.appendChild(messageTimestamp);

            /**
             * Edit
             */
            if(message.created_at != message.updated_at)
            {
                let editDateSpan = document.createElement('span');
                editDateSpan.classList.add('message-edit-date');
                let editedDate = new Date(message.updated_at);
                editDateSpan.innerHTML = ` (<i class="fas fa-edit"></i>` + editedDate.toLocaleString() + `)`;

                messageDataContainerHeader.appendChild(editDateSpan);
            }

            messageDataContainer.appendChild(messageDataContainerHeader);
        }

        /**
         * Message
         */
        let messageDataContent = document.createElement('div');
        messageDataContent.classList.add(
            message.author.id == currentUser.id 
            ? 'message-data-content-me' 
            : 'message-data-content'
        );

        let messageContentSubContainer = document.createElement('div');
        messageContentSubContainer.classList.add(message.author.id == currentUser.id ? 'message-text-me' : 'message-text-other');

        if(message.type == 1){
            messageContentSubContainer.innerHTML = message.message;

        } else if(message.type > 1 && message.type < 6) {

            messageContentSubContainer.classList.add('message-event');

            let faEventIcon = document.createElement('i');
            faEventIcon.classList.add('fas');            

            if(message.type == 2) {

                faEventIcon.classList.add('fa-sign-in');
                messageContentSubContainer.appendChild(faEventIcon);
                messageContentSubContainer.innerHTML += ' Belépett a csoportba';
            } else if(message.type == 3) {

                faEventIcon.classList.add('fa-sign-out');
                messageContentSubContainer.appendChild(faEventIcon);
                messageContentSubContainer.innerHTML += ' Kilépett a csoportból';
            } else if(message.type == 4) {

                faEventIcon.classList.add('fa-ban');
                messageContentSubContainer.appendChild(faEventIcon);
                messageContentSubContainer.innerHTML += ' Ban-olták a csoportból';
            } else if(message.type == 5) {

                faEventIcon.classList.add('fa-thumbtack');
                messageContentSubContainer.appendChild(faEventIcon);
                messageContentSubContainer.innerHTML += ' Kitűzött egy üzenetet';
            }
        }

        messageDataContent.appendChild(messageContentSubContainer);

        /**
         * Files
         */
        if(message.files != null && message.files != undefined && message.files.length > 0)
        {
            messageDataContainer.appendChild(this.messageFilesBlock(message));
        }

        messageDataContainer.appendChild(messageDataContent);

        if(message.reply_to != null)
        {
            messageContainer.appendChild(messageReplyBlock);
        }

        messageBodyContainer.appendChild(messageProfilePicture);
        messageBodyContainer.appendChild(messageDataContainer);

        messageContainer.appendChild(messageBodyContainer);

        //URL preview
        if(message.metadata != null && message.metadata != undefined)
        {
            messageContainer.appendChild(this.messageEmbedBlock(message.metadata));
        }

        return messageContainer;
    }

    replyToBlock(messageReply) {

        let messageReplyContainer = document.createElement('div');
        messageReplyContainer.classList.add('message-reply-container');
        messageReplyContainer.setAttribute('data-parent-id', messageReply.id);

        ScrollHandler.initScrollToSpecificMessage(messageReplyContainer);

        let messageReplyBodyContainer = document.createElement('div');
        messageReplyBodyContainer.classList.add('message-reply-body-container');

        let messageReplyHeader = document.createElement('div');
        messageReplyHeader.classList.add('message-reply-header');

        let profilePictureHolder = document.createElement('div');
        profilePictureHolder.classList.add('profile-picture-holder');
        profilePictureHolder.setAttribute('data-user-id', messageReply.author.id);
        profilePictureHolder.classList.add('message-reply-profile-picture-holder');

        if(messageReply.author.profile_picture != null){

            let messageProfilePictureImage = document.createElement('img');
            messageProfilePictureImage.src = window.hellmione.config.urls.file.preview.replace('0', messageReply.author.profile_picture.file_id);

            profilePictureHolder.appendChild(messageProfilePictureImage);

            if(messageReply.author.profile_picture.border != null){

                let profilePictureBorder = document.createElement('div');
                profilePictureBorder.classList.add('profile-picture-border');
                profilePictureBorder.style.backgroundImage = 'url(' + window.hellmione.config.urls.file.preview.replace('0', messageReply.author.profile_picture.border.file_id) + ')';

                profilePictureHolder.appendChild(profilePictureBorder);
            }
        }

        messageReplyHeader.appendChild(profilePictureHolder);

        let messageReplyUsername = document.createElement('span');
        messageReplyUsername.classList.add('message-reply-username');
        messageReplyUsername.innerHTML = messageReply.author.html_name ?? messageReply.author.name;

        messageReplyHeader.appendChild(messageReplyUsername);

        //User title
        let messageReplyTitleBracketOpen = document.createElement('span');
        messageReplyTitleBracketOpen.classList.add('user-title-bracket');
        messageReplyTitleBracketOpen.innerHTML = ' [ ';

        let messageReplyTitle = document.createElement('span');
        messageReplyTitle.classList.add('message-reply-title');
        messageReplyTitle.innerHTML = messageReply.author.title;

        let messageReplyTitleBracketClose = document.createElement('span');
        messageReplyTitleBracketClose.classList.add('user-title-bracket');
        messageReplyTitleBracketClose.innerHTML = ' ]';

        messageReplyHeader.appendChild(messageReplyTitleBracketOpen);
        messageReplyHeader.appendChild(messageReplyTitle);
        messageReplyHeader.appendChild(messageReplyTitleBracketClose);

        let messageReplyTimestamp = document.createElement('span');
        messageReplyTimestamp.classList.add('message-timestamp');
        let createdAt = new Date(messageReply.created_at);
        messageReplyTimestamp.innerText = ' (' + createdAt.toLocaleString() + ')';

        messageReplyHeader.appendChild(messageReplyTimestamp);

        messageReplyBodyContainer.appendChild(messageReplyHeader);

        let messageReplyContent = document.createElement('div');
        messageReplyContent.classList.add('message-reply-content');
        messageReplyContent.innerHTML = messageReply.clean_content.substr(0, 50);

        messageReplyBodyContainer.appendChild(messageReplyContent);

        messageReplyContainer.appendChild(messageReplyBodyContainer);

        return messageReplyContainer;
    }

    pinnedByBlock(pinnedMessage) {

        let pinnedByContainer = document.createElement('div');
        pinnedByContainer.classList.add('pinned-by-container');

        //Pinned icon
        let pinnedByIcon = document.createElement('i');
        pinnedByIcon.classList.add('fas');
        pinnedByIcon.classList.add('fa-thumbtack');
        

        let pinnedByHeader = document.createElement('div');
        pinnedByHeader.classList.add('pinned-by-header');
        pinnedByHeader.innerHTML = 'Pinned by ';

        let pinnedByUsername = document.createElement('span');
        pinnedByUsername.classList.add('pinned-by-username');
        pinnedByUsername.setAttribute('data-user-id', pinnedMessage.pinned_by.id);
        pinnedByUsername.innerHTML = pinnedMessage.pinned_by.html_name ?? pinnedMessage.pinned_by.name;

        //Pin timestamp
        let pinnedByTimestamp = document.createElement('span');
        pinnedByTimestamp.classList.add('pinned-by-timestamp');
        let createdAt = new Date(pinnedMessage.created_at);
        pinnedByTimestamp.innerHTML = ' (' + createdAt.toLocaleString() + ')';

        pinnedByContainer.appendChild(pinnedByIcon);
        pinnedByHeader.appendChild(pinnedByUsername);
        pinnedByContainer.appendChild(pinnedByHeader);
        pinnedByContainer.appendChild(pinnedByTimestamp);

        return pinnedByContainer;
    }

    messageFilesBlock(message) {

        let files = message.files;

        let fileUrls = window.hellmione.config.urls.file;

        let messageFilesContainer = document.createElement('div');
        messageFilesContainer.classList.add('message-files-container');

        let fancyBoxObjects = [];

        for(let i = 0; i < files.length; i++)
        {
            let messageFile = document.createElement('div');
            messageFile.classList.add('message-file');
            messageFile.setAttribute('data-id', files[i].id);
            messageFile.setAttribute('message-id', message.id);

            let messageFileHeader = document.createElement('div');
            messageFileHeader.classList.add('message-file-header');

            if(message.author.id == window.currentUser.id){

                let deleteAttachmentIcon = document.createElement('i');
                deleteAttachmentIcon.classList.add('far');
                deleteAttachmentIcon.classList.add('fa-trash-alt');
                deleteAttachmentIcon.classList.add('message-file-delete-icon');
                deleteAttachmentIcon.style.cursor = 'pointer';
                deleteAttachmentIcon.style.color = 'red';
                deleteAttachmentIcon.addEventListener('click', () => {

                    if(document.querySelector('.pinned-messages-modal') != null) {
                        return;
                    }

                    if(confirm('Are you sure you want to delete this attachment?') == false) {
                        return;
                    }

                    axios
                        .post(fileUrls.deleteAttachment,
                            {
                                id: message.id,
                                file_id: files[i].id
                            }
                        )
                        .then(response => {
                            messageFile.remove();
                        });
                });

                messageFileHeader.appendChild(deleteAttachmentIcon);
            }

            let messageFileName = document.createElement('span');
            messageFileName.classList.add('message-file-name');
            messageFileName.innerHTML = files[i].name.substr(0, 20) + '...';      

            messageFileHeader.appendChild(messageFileName);

            messageFile.appendChild(messageFileHeader);

            /*
            * Image
            */
            let isImage = this.imageExtensions.includes(files[i].name.split('.').pop().toLowerCase());
            
            let messageFileImgContainer = document.createElement('div');
            messageFileImgContainer.classList.add('message-file-img-container');

            let messageFileImg = null;

            if(isImage){

                let filePreviewUrl = CommonHelper.getImagePreviewUrl(files[i].id);

                messageFileImg = document.createElement('img');
                messageFileImg.classList.add('message-file-img');
                messageFileImg.setAttribute('src', filePreviewUrl);

                fancyBoxObjects.push({
                    src: filePreviewUrl,
                    caption: files[i].name
                });

                messageFileImg.addEventListener('click', () => {

                    Fancybox.show(fancyBoxObjects);
                });
                
            } else {
                messageFileImg = document.createElement('i');
                messageFileImg.classList.add('fa');
                messageFileImg.classList.add('fa-file');

                messageFileImg.addEventListener('click', () => {

                    //Download file
                    axios.get(fileUrls.download.replace('0', files[i].id))
                        .then((response) => {

                            axios.post(fileUrls.download, {
                                id: files[i].id
                            });
                        })
                        .catch((error) => {
                            console.log(error);
                        });
                });
            }

            messageFileImgContainer.appendChild(messageFileImg);
            messageFile.appendChild(messageFileImgContainer);

            messageFilesContainer.appendChild(messageFile);
        }

        Fancybox.bind('[data-fancybox="gallery"]', {
        // Your custom options for a specific gallery
        });

        return messageFilesContainer;
        
    }

    /**
     * TODO: Refactor
     * @param {*} metadataRaw 
     * @returns 
     */
    messageEmbedBlock(metadataRaw) {

        let metadata = JSON.parse(metadataRaw);

        let videoProviders = ['youtube', 'vimeo', 'tiktok'];
        const providerColors = {
            'YouTube': '#ff0000',
            'TikTok': '#000000',
            'Spotify': '#1DB954'
        };

        const borderColor = providerColors[metadata.provider] || '#1e1f22';
        const isVideo = videoProviders.includes(metadata.provider.toLowerCase()) && metadata.embed_html;

        let linkPreviewCard = DOMHelper.makeObject('div', {
            classes: ['link-preview-card' ],
            style: `border-left-color: ${borderColor}`
        });

        let providerHeader = DOMHelper.makeObject('div', {
            classes: ['provider-header']
        });

        if(metadata.favicon) {

            let providerFavicon = DOMHelper.makeObject('img', {
                classes: ['provider-favicon'],
                src: metadata.favicon
                
            });

            providerHeader.appendChild(providerFavicon);
        }

        let providerName = DOMHelper.makeObject('div', {
            classes: ['provider-name'],
            innerHTML: metadata.provider || ''
        });

        providerHeader.appendChild(providerName);

        let previewTitle = DOMHelper.makeObject('div', {
            classes: ['preview-title'],
            innerHTML: `<a href="${metadata.url}" target="_blank">${metadata.title}</a>`
        });

        let mediaContainer = DOMHelper.makeObject('div', {
            classes: ['media-container']
        });

        if(isVideo) {

            let videoWrapper = DOMHelper.makeObject('div', 
                {
                    classes: ['video-wrapper']
                },
                //Events
                {
                    click: () => {
                        videoWrapper.innerHTML =  metadata.embed_html;
                    }
                }
            );

            let previewImg = DOMHelper.makeObject('img', {
                classes: ['preview-img'],
                src: metadata.image 
            });

            let playButtonOverlay = DOMHelper.makeObject('div', {
                classes: ['play-button-overlay'],
                innerHTML: '▶'
            });

            videoWrapper.appendChild(previewImg);
            videoWrapper.appendChild(playButtonOverlay);

            mediaContainer.appendChild(videoWrapper);
        } else {

            let previewImg = DOMHelper.makeObject('img', {
                classes: ['preview-img'],
                src: metadata.image
            });

            mediaContainer.appendChild(previewImg);
        }

        let previewDescription = DOMHelper.makeObject('div', {
            classes: ['preview-description'],
            innerHTML: metadata.description || ''
        });

        linkPreviewCard.appendChild(providerHeader);
        linkPreviewCard.appendChild(previewTitle);
        linkPreviewCard.appendChild(mediaContainer);
        linkPreviewCard.appendChild(previewDescription);

        return linkPreviewCard;        
    }
}