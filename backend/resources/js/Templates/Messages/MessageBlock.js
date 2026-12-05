import ContextMenu from '/resources/js/Handlers/ContextMenu/Chat/ContextMenu.js';
import ProfileCardHandler from '/resources/js/Handlers/Message/ProfileCardHandler.js';
import CommonHelper from '../../Helpers/CommonHelper';
import DOMHelper from '../../Helpers/DOMHelper';
import DateHelper from '../../Helpers/DateHelper';

//Subtemplates
import ReplyBlock from './ReplyBlock';
import FileBlock from './FileBlock';
import LinkPreviewBlock from './LinkPreviewBlock';
import ProfileHandler from '../../Handlers/Profile/ProfileHandler';

export default class MessageBlock {

    /**
     * @type {ContextMenu}
     */
    contextMenu = null;

    previousMessageAuthorId = 0;

    constructor() {
        /**
         * @todo Refactor
         */
        this.contextMenu = new ContextMenu(document.querySelector('.context-menu'));
    }

    content(message, currentUser, isFromSearch = false, nextMessageAuthor = 0)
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
        
        let messageContainer = DOMHelper.makeObject('div', {
            classes: ['message-container'],
            data: {
                'timestamp': DateHelper.getJsUTCDate(message.created_at).getTime() / 1000,
                'id': message.id,
                'type': message.type,
                'user-id': message.author.id
            }
        });

        let createdAt = DateHelper.getJsClientDate(message.created_at, true);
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
            messageReplyBlock = ReplyBlock.content(message.reply_to);
        }

        let messageBodyContainer = DOMHelper.makeObject('div', {
            classes: ['message-body-container']
        });

        let messageProfilePicture = DOMHelper.makeObject('div', {
            classes: ['message-profile-picture']
        });

        let messageDataContainer = DOMHelper.makeObject('div', {
            classes: ['message-data-container']
        });

        if(nextMessageAuthor != message.author.id || message.reply_to_id != null)
        {
            /**
             * Profile Picture
             */
            let profilePictureHolder = DOMHelper.makeObject('div', {
                classes: ['profile-picture-holder', 'message-profile-picture-holder'],
                data: {
                    'user-id': message.author.id
                }
            });

            profilePictureHolder.addEventListener('click', (event) => {
                let profileHandler = new ProfileHandler();
                profileHandler.loadProfile(message.author.id);    
            });

            if(message.author.profile_picture != null){

                let messageProfilePictureImage = DOMHelper.makeObject('img', {
                    classes: ['realtime-update-profile-picture'],
                    src: CommonHelper.getImagePreviewUrl(message.author.profile_picture.file_id)
                });

                profilePictureHolder.appendChild(messageProfilePictureImage);

                if(message.author.profile_picture.border != null){

                    let profilePictureBorder = DOMHelper.makeObject('div', {
                        classes: ['profile-picture-border'],
                        style: "background-image: url('" + CommonHelper.getImagePreviewUrl(message.author.profile_picture.border.file_id) + "')"
                    })

                    profilePictureHolder.appendChild(profilePictureBorder);
                }
            }

            messageProfilePicture.appendChild(profilePictureHolder);

            /**
             * Data
             */
            let messageDataContainerHeader = DOMHelper.makeObject('div', {
                classes: ['message-data-header']
            });

            //Status
            let messageAuthorStatusContainer = DOMHelper.makeObject('div', {
                classes: ['message-author-status-container'],
                title: message.author.status.name
            });

            let messageAuthorStatus = DOMHelper.makeObject('img', {
                classes: ['message-author-status-img', 'user-status-global'],
                data: {
                    'user-id': message.author.id
                },
                src: CommonHelper.getImagePreviewUrl(message.author.status.file_id)
            });

            messageAuthorStatusContainer.appendChild(messageAuthorStatus);

            messageDataContainerHeader.appendChild(messageAuthorStatusContainer);

            //Username
            let messageUsername = DOMHelper.makeObject('span', {
                classes: ['message-username'],
                data: {
                    'user-id': message.author.id
                },
                innerHTML: message.author.html_name ?? message.author.name
            });

            //ProfileCardHandler.assignEventToUsernameElement(messageUsername, message.author);
            
            messageUsername.addEventListener('click', (event) => {
                let profileHandler = new ProfileHandler();
                profileHandler.loadProfile(message.author.id);    
            });

            messageDataContainerHeader.appendChild(messageUsername);

            //Author title
            let messageTitle = document.createElement('span');

            if(message.author.title != null)
            {
                let titleContainerSpan = DOMHelper.makeObject('span', {
                    classes: ['message-title-container']
                });

                let userTitleBracketOpen = DOMHelper.makeObject('span', {
                    classes: ['user-title-bracket'],
                    innerHTML: ' [ '
                });

                messageTitle = DOMHelper.makeObject('span', {
                    classes: ['message-title'],
                    data: {
                        'user-id': message.author.id
                    },
                    innerHTML: message.author.title
                });

                let userTitleBracketClose = DOMHelper.makeObject('span', {
                    classes: ['user-title-bracket'],
                    innerHTML: ' ]'
                });

                titleContainerSpan.appendChild(userTitleBracketOpen);
                titleContainerSpan.appendChild(messageTitle);
                titleContainerSpan.appendChild(userTitleBracketClose);

                messageDataContainerHeader.appendChild(titleContainerSpan);
            }

            /**
             * Timestamp
             */
            let messageTimestamp = DOMHelper.makeObject('span', {
                classes: ['message-timestamp'],
                innerHTML: DateHelper.getRelativeTimeFormat(createdAt.getTime())
            });

            messageDataContainerHeader.appendChild(messageTimestamp);

            messageDataContainer.appendChild(messageDataContainerHeader);
        } else {
            messageContainer.classList.add('message-no-header');
        }

        /**
         * Message
         */
        let messageDataContent = document.createElement('div');
        messageDataContent.classList.add(
            message.author.id == window.currentUser.id 
            ? 'message-data-content-me' 
            : 'message-data-content'
        );

        let messageContentSubContainer = DOMHelper.makeObject('div', {
            classes: [
                'message-html-content',
                message.author.id == window.currentUser.id 
                ? 'message-text-me' 
                : 'message-text-other'
            ]
        });

        if(message.type == 1){
            messageContentSubContainer.innerHTML = message.message;

        } else if(message.type > 1 && message.type < 6) {

            messageContentSubContainer.classList.add('message-event');

            let faEventIcon = DOMHelper.makeObject('i', {
                classes: ['fas']
            });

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

        /**
         * Edit
         */
        if(message.created_at != message.updated_at)
        {
            let editedDate = DateHelper.getJsClientDate(message.updated_at, true);
            
            let editedSpan = DOMHelper.makeObject('span', {
                classes: ['message-edited'],
                innerHTML: ' (<i class="fas fa-edit"></i>)',
                title: 'Edited at: ' + DateHelper.getRelativeTimeFormat(editedDate.getTime())
            });

            messageContentSubContainer.appendChild(editedSpan);
        }

        messageDataContent.appendChild(messageContentSubContainer);

        /**
         * Files
         */
        if(message.files != null && message.files != undefined && message.files.length > 0)
        {
            messageDataContent.appendChild(FileBlock.content(message));
        }

        messageDataContainer.appendChild(messageDataContent);

        if(message.reply_to != null)
        {
            messageContainer.appendChild(messageReplyBlock);
        }

        messageBodyContainer.appendChild(messageProfilePicture);
        messageBodyContainer.appendChild(messageDataContainer);

        //URL preview
        if(message.metadata != null && message.metadata != undefined)
        {
            let metadataArray = JSON.parse(message.metadata);

            if(Array.isArray(metadataArray) == false)
            {
                metadataArray = [metadataArray];
            }
            
            metadataArray.forEach(metadata => {
                messageDataContainer.appendChild(LinkPreviewBlock.content(metadata));
            });
        }

        messageContainer.appendChild(messageBodyContainer);
        
        return messageContainer;
    }
}