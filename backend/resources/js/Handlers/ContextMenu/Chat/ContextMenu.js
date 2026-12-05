import axios from 'axios';
import ReactionTemplates from '/resources/js/Templates/Reactions/ReactionTemplates.js';
import MessageHelper from '../../../Helpers/MessageHelper';

export default class ContextMenu {

    activeMessageId = null;
    contextMenu = null;

    urls = {};

    constructor(contextMenu) {
        this.contextMenu = contextMenu;
        this.urls = window.hellmione.config.urls.message;
    }

    Init()
    {
        document.querySelectorAll('.message-container').forEach(messageContainer => {

            if(messageContainer == null) {
                return;
            }

            this.assignEvenTo(messageContainer);
        });

        if(this.contextMenu != null) {
            
            this.contextMenu.querySelectorAll('button').forEach(button => {

                button.addEventListener('click', (e) => {
                    const action = e.currentTarget.dataset.action;

                    if (!action) return;

                    if (action === 'reply') {
                        this.handleReply();
                    }

                    if (action === 'edit') {
                        this.handleEdit();
                    }

                    if (action === 'delete') {
                        this.handleDelete();
                    }

                    if (action === 'copy') {
                        this.handleCopy();
                    }

                    if(action === 'check-reactions') {
                        this.handleCheckReactions();
                    }

                    if(action === 'pin') {
                        this.handlePin();
                    }

                    this.contextMenu.classList.add('hidden');
                });
            });
        }
    }

    assignEvenTo(messageContainer) {

        messageContainer.addEventListener('contextmenu', (e) => {

            if(document.querySelector('.pinned-messages-modal') != null) {
                return;
            }

            e.preventDefault();
            
            const menu = document.getElementById('context-menu');
            const messageAuthorId = messageContainer.getAttribute('data-user-id');
            let activeMessageId = messageContainer.getAttribute('data-id');
            menu.setAttribute('active-message-id', activeMessageId);

            if(messageAuthorId != window.currentUser.id || messageContainer.getAttribute('data-type') > 1) {
                let editButton = menu.querySelector('button[data-action="edit"]');
                let deleteButton = menu.querySelector('button[data-action="delete"]');

                if (editButton) {
                    editButton.classList.add('hidden');
                }

                if (deleteButton) {
                    deleteButton.classList.add('hidden');
                }
            } else {

                let editButton = menu.querySelector('button[data-action="edit"]');
                let deleteButton = menu.querySelector('button[data-action="delete"]');

                if (editButton) {
                    editButton.classList.remove('hidden');
                }

                if (deleteButton) {
                    deleteButton.classList.remove('hidden');
                }
            }

            menu.style.top = `${e.clientY}px`;
            menu.style.left = `${e.clientX}px`;
            menu.classList.remove('hidden');
            

            document.addEventListener('click', function () {
                menu.classList.add('hidden');
            });
        });
    }

    handleReply() {
        let activeMessageId = this.contextMenu.getAttribute('active-message-id');

        console.log('reply', activeMessageId);

        let messageInputContainer = document.querySelector('.message-input-container');
        let messageInputForm = messageInputContainer.querySelector('form');

        if(messageInputContainer == null) {
            return;
        }

        messageInputContainer.querySelector('.ck-editor__editable').focus();

        console.log("activeId: ", activeMessageId);

        let messageContainer = document.querySelector(`.message-container[data-id="${activeMessageId}"]`);

        if(messageContainer == null) {
            return;
        }

        messageContainer.classList.add('message-replying');

        let messageInputReplyToContainer = document.createElement('div');
        messageInputReplyToContainer.classList.add('message-input-reply-to-container');

        let replyToSpan = document.createElement('span');
        replyToSpan.textContent = 'Replying to: ';
        replyToSpan.classList.add('reply-to-span-input');
        messageInputReplyToContainer.appendChild(replyToSpan);

        let messageDataHeader = messageContainer.querySelector('.message-data-header');

        if(messageDataHeader != null) {
            messageInputReplyToContainer.appendChild(messageDataHeader.cloneNode(true));
        } else {
            
            messageDataHeader = MessageHelper.findClosestDataHeader(messageContainer);
            messageDataHeader.querySelector('.message-timestamp').innerHTML = messageContainer.title;

            messageInputReplyToContainer.appendChild(messageDataHeader.cloneNode(true));
        }

        let deleteReplyToButton = document.createElement('button');
        deleteReplyToButton.classList.add('delete-reply-to-button');
        deleteReplyToButton.innerHTML = '<i class="fa fa-times" aria-hidden="true"></i>';
        deleteReplyToButton.addEventListener('click', () => {
            messageInputReplyToContainer.remove();

            messageInputForm.querySelector('input[name="reply_to_id"]').remove();
            messageContainer.classList.remove('message-replying');
        });
        messageInputReplyToContainer.appendChild(deleteReplyToButton);

        messageInputContainer.prepend(messageInputReplyToContainer);

        let replyToHiddenInput = document.createElement('input');
        replyToHiddenInput.type = 'hidden';
        replyToHiddenInput.name = 'reply_to_id';
        replyToHiddenInput.value = activeMessageId;

        messageInputForm.appendChild(replyToHiddenInput);
    }

    handleEdit() {

        let activeMessageId = this.contextMenu.getAttribute('active-message-id');

        console.log('edit', activeMessageId);

        let messageInputContainer = document.querySelector('.message-input-container');
        let messageInputForm = messageInputContainer.querySelector('form');

        if(messageInputContainer == null) {
            return;
        }

        let messageContainer = document.querySelector(`.message-container[data-id="${activeMessageId}"]`);
        let messageDataHeader = messageContainer.querySelector('.message-data-header').cloneNode(true);

        if(messageDataHeader == null) {
            messageDataHeader = MessageHelper.findClosestDataHeader(messageContainer).cloneNode(true);
            messageDataHeader.querySelector('.message-timestamp').innerHTML = messageContainer.title;
        }

        messageContainer.classList.add('message-editing');

        messageInputForm.action = this.urls.update;

        messageInputContainer.querySelector('.ck-editor__editable').focus();

        //Handle content
        let messageContent = messageContainer.querySelector('.message-html-content').cloneNode(true);

        if(messageContent.querySelector('.message-edited') !== null){
            messageContent.querySelector('.message-edited').remove();
        }

        window.editor.setData(messageContent.innerHTML);

        //Edited message header
        let messageInputEditContainer = document.createElement('div');
        messageInputEditContainer.classList.add('message-input-edit-container');

        let replyToSpan = document.createElement('span');
        replyToSpan.textContent = 'Editing: ';
        replyToSpan.classList.add('edit-span-input');
        messageInputEditContainer.appendChild(replyToSpan);

        messageInputEditContainer.appendChild(messageDataHeader);

        let deleteReplyToButton = document.createElement('button');
        deleteReplyToButton.classList.add('delete-edit-button');
        deleteReplyToButton.innerHTML = '<i class="fa fa-times" aria-hidden="true"></i>';
        deleteReplyToButton.addEventListener('click', () => {

            messageInputEditContainer.remove();
            messageContainer.classList.remove('message-editing');
            messageInputForm.querySelector('input[name="id"]').remove();
            window.editor.setData('');

            messageInputForm.action = this.urls.create;
        });

        let replyToHiddenInput = document.createElement('input');
        replyToHiddenInput.type = 'hidden';
        replyToHiddenInput.name = 'id';
        replyToHiddenInput.value = activeMessageId;

        messageInputForm.appendChild(replyToHiddenInput);

        messageInputEditContainer.appendChild(deleteReplyToButton);
        messageInputContainer.prepend(messageInputEditContainer);
    }

    handleDelete() {

        let activeMessageId = this.contextMenu.getAttribute('active-message-id');

        console.log('delete', activeMessageId);

        if (confirm('Are you sure you want to delete this message?')) {

            axios
                .post(this.urls.delete, {
                    id: activeMessageId
                })
                .then(response => {
                    console.log(response);
                }).catch(error => {
                    console.log(error);
                });
        }
    }

    handleCheckReactions() {

        let activeMessageId = this.contextMenu.getAttribute('active-message-id');

        axios
        .post(this.urls.getReactions, { message_id: activeMessageId})
        .then(response => {
            console.log(response.data.data);
            
            let reactionInfoWindow = ReactionTemplates.reactionInfoWindow(response.data.data);

            document.body.appendChild(reactionInfoWindow);

        }).catch(error => {
            console.log(error);
        });
    }

    handlePin() {

        let activeMessageId = this.contextMenu.getAttribute('active-message-id');

        console.log('pin', activeMessageId);

        axios
            .post(this.urls.pin, {
                message_id: activeMessageId,
                group_id: window.currentGroup.id
            })
            .then(response => {
                let realData = response.data.data;

                /*if(realData.status == 'added') {
                    document.querySelector(`.message-container[data-id="${activeMessageId}"]`).classList.add('message-pinned');
                } else {
                    document.querySelector(`.message-container[data-id="${activeMessageId}"]`).classList.remove('message-pinned');
                }*/

            })
            .catch(error => {
                console.log(error);
            });
    }
}