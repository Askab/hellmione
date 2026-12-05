import DOMHelper from "../../Helpers/DOMHelper";
import ScrollHandler from '/resources/js/Handlers/Message/ScrollHandler.js';

export default class ReplyBlock {

    static content(messageReply) {

        let messageReplyContainer = DOMHelper.makeObject('div', {
            classes: ['message-reply-container'],
            data: {
                'parent-id': messageReply.id
            }
        });

        ScrollHandler.initScrollToSpecificMessage(messageReplyContainer);

        let messageReplyBodyContainer = DOMHelper.makeObject('div', {
            classes: ['message-reply-body-container']
        });

        let messageReplyHeader = DOMHelper.makeObject('div', {
            classes: ['message-reply-header']
        });

        let profilePictureHolder = DOMHelper.makeObject('div', {
            classes: ['profile-picture-holder', 'message-reply-profile-picture-holder'],
            data: {
                'user-id': messageReply.author.id
            }
        });

        if(messageReply.author.profile_picture != null){

            let messageProfilePictureImage = DOMHelper.makeObject('img', {
                src: window.hellmione.config.urls.file.preview.replace('0', messageReply.author.profile_picture.file_id)
            });

            profilePictureHolder.appendChild(messageProfilePictureImage);

            if(messageReply.author.profile_picture.border != null){

                let profilePictureBorder = DOMHelper.makeObject('div', {
                    classes: ['profile-picture-border'],
                    style: {
                        'background-image': 'url(' + window.hellmione.config.urls.file.preview.replace('0', messageReply.author.profile_picture.border.file_id) + ')'
                    }
                });

                profilePictureHolder.appendChild(profilePictureBorder);
            }
        }

        messageReplyHeader.appendChild(profilePictureHolder);

        let messageReplyUsername = DOMHelper.makeObject('span', {
            classes: ['message-reply-username'],
            innerHTML: messageReply.author.html_name ?? messageReply.author.name
        });

        messageReplyHeader.appendChild(messageReplyUsername);

        //User title
        let messageReplyTitleBracketOpen = DOMHelper.makeObject('span', {
            classes: ['user-title-bracket'],
            innerHTML: ' [ '
        });

        let messageReplyTitle = DOMHelper.makeObject('span', {
            classes: ['message-reply-title'],
            innerHTML: messageReply.author.title
        });

        let messageReplyTitleBracketClose = DOMHelper.makeObject('span', {
            classes: ['user-title-bracket'],
            innerHTML: ' ]'
        });

        messageReplyHeader.appendChild(messageReplyTitleBracketOpen);
        messageReplyHeader.appendChild(messageReplyTitle);
        messageReplyHeader.appendChild(messageReplyTitleBracketClose);

        let createdAt = new Date(messageReply.created_at);

        let messageReplyTimestamp = DOMHelper.makeObject('span', {
            classes: ['message-reply-timestamp'],
            innerHTML: ' (' + createdAt.toLocaleString() + ')'
        });

        messageReplyHeader.appendChild(messageReplyTimestamp);

        messageReplyBodyContainer.appendChild(messageReplyHeader);

        let messageReplyContent = DOMHelper.makeObject('div', {
            classes: ['message-reply-content'],
            innerHTML: messageReply.clean_content.substr(0, 50)
        });

        messageReplyBodyContainer.appendChild(messageReplyContent);

        messageReplyContainer.appendChild(messageReplyBodyContainer);

        return messageReplyContainer;
    }
}