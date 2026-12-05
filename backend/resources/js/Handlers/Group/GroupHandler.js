import Window from '/resources/js/UI/Window/Common/Window.js';
import WindowMembers from '/resources/js/UI/Window/Templates/Group/WindowMembers.js';
import MessageBlock from '/resources/js/Templates/Messages/MessageBlock.js';
import PinnedByBlock from '../../Templates/Messages/PinnedByBlock';
import FileBlock from '../../Templates/Messages/FileBlock';
import DOMHelper from '../../Helpers/DOMHelper';
import ReactionTemplates from '/resources/js/Templates/Reactions/ReactionTemplates.js';
import ScrollHandler from '../Message/ScrollHandler';
import CommonHelper from '../../Helpers/CommonHelper';
import WindowCreateGroup from '../../UI/Window/Templates/Group/WindowCreateGroup';
import axios from "axios";

export default class GroupHandler {

    constructor() {}

    static initGroupActionButtons() {

        let urls = window.hellmione.config.urls;

        let addMemberButton = document.querySelector('#current-group-add-button');

        if(addMemberButton) {

            document.querySelector('#current-group-add-button').addEventListener('click', (e) => {
                e.preventDefault();

                axios
                    .post(urls.group.getMembersWhoCanJoin, {
                        group_id: window.currentGroup.id
                    })
                    .then(response => {
                        let memberWindowBody = WindowMembers.build(response.data.data, true);

                        let windowModal = new Window({
                            title: 'Add members',
                            content: memberWindowBody,
                            footer: '',
                            id: 'add-members-modal',
                            class: 'add-members-modal'
                        });

                        windowModal.setSubmitEvent(
                            () => {
                                let memberCheckboxes = document.querySelectorAll('.window-member-container input[type="checkbox"]:checked');

                                let memberIds = [];

                                memberCheckboxes.forEach(memberCheckbox => {
                                    memberIds.push(memberCheckbox.value);
                                });

                                axios.post(urls.group.addMembers, {
                                    group_id: window.currentGroup.id,
                                    user_ids: memberIds
                                })
                                .then(response => {
                                    window.close();
                                })
                                .catch(error => {
                                    console.error(error);
                                });
                            }
                        );

                        windowModal.open();
                        
                    })
                    .catch(error => {
                        console.error(error);
                    });
            });
        }

        let removeMemberButton = document.querySelector('#current-group-remove-button');

        if(removeMemberButton) {
            removeMemberButton.addEventListener('click', (e) => {
                e.preventDefault();

                axios
                    .post(urls.group.getMembers, {
                        group_id: window.currentGroup.id
                    })
                    .then(response => {
                        let memberWindowBody = WindowMembers.build(response.data.data, true);

                        let windowModal = new Window({
                            title: 'BAN members',
                            content: memberWindowBody,
                            footer: '',
                            id: 'ban-members-modal',
                            class: 'ban-members-modal'
                        });

                        windowModal.setSubmitEvent(
                            () => {
                                let memberCheckboxes = document.querySelectorAll('.window-member-container input[type="checkbox"]:checked');

                                let memberIds = [];

                                memberCheckboxes.forEach(memberCheckbox => {
                                    memberIds.push(memberCheckbox.value);
                                });

                                axios.post(urls.group.removeMembers, {
                                    group_id: window.currentGroup.id,
                                    user_ids: memberIds
                                })
                                .then(response => {
                                    window.close();
                                })
                                .catch(error => {
                                    console.error(error);
                                });
                            }
                        );

                        windowModal.open();
                        
                    })
                    .catch(error => {
                        console.error(error);
                    });
            });
        }

        let leaveGroupButton = document.querySelector('#current-group-leave-button');

        if(leaveGroupButton){
            leaveGroupButton.addEventListener('click', (e) => {
                e.preventDefault();

                if (!confirm('Are you sure to leave this group?')) {
                    return;
                }

                axios.post(urls.group.leave, {
                    group_id: window.currentGroup.id
                })
                .then(response => {
                    window.location.href = urls.common.home;
                })
                .catch(error => {
                    console.error(error);
                });
            });
        }

        document.querySelector('#current-group-delete-messages-button').addEventListener('click', (e) => {

            e.preventDefault();

            if (!confirm('Biztosan törlöd a beszélgetést?')) {
                return;
            }

            axios.post(urls.group.deleteMessages, {
                group_id: window.currentGroup.id
            })
            .then(response => {
                window.location.href = urls.common.home;
            })
            .catch(error => {
                console.error(error);
            });
            
        });

        document.querySelector('#current-group-pinned-messages-button').addEventListener('click', (e) => {

            e.preventDefault();

            axios.post(urls.group.getPinnedMessages, {
                group_id: window.currentGroup.id
            })
            .then(response => {
                //window.location.href = urls.common.home;
                let pinnedMessagesContainer = document.createElement('div');
                pinnedMessagesContainer.classList.add('pinned-messages-container');

                let windowModal = new Window({
                    title: 'Pinned messages',
                    content: pinnedMessagesContainer,
                    footer: '',
                    id: 'pinned-messages-modal',
                    class: 'pinned-messages-modal'/*,
                    style: {
                        width: '62%',
                        height: '700px'
                    }*/
                });

                let pinnedMessages = response.data.data;
                let messageBlock = new MessageBlock();

                pinnedMessages.forEach(pinnedMessage => {
                    
                    let messageChatBlock = messageBlock.content(pinnedMessage.message, window.currentUser);

                    messageChatBlock.prepend(PinnedByBlock.content(pinnedMessage));

                    messageChatBlock.addEventListener('click', async () => {

                        ScrollHandler.scrollToMessageByData(pinnedMessage.message.id);

                        windowModal.close();
                    });

                    pinnedMessagesContainer.appendChild(messageChatBlock);
                });

                windowModal.setSubmitEvent(
                    () => {
                        windowModal.close();
                    }
                );

                /**
                 * @todo Make this prettier
                 */
                if(pinnedMessages.length == 0) {
                    pinnedMessagesContainer.innerHTML = 'There are no pinned messages';
                    pinnedMessagesContainer.style.color = 'white';
                    windowModal.open();
                    return;
                }

                windowModal.open();
            })
            .catch(error => {
                console.error(error);
            });
            
        });

        document.querySelector('#current-group-files-button').addEventListener('click', (e) => {

            e.preventDefault();

            axios.post(urls.group.getFiles, {
                group_id: window.currentGroup.id
            })
            .then(response => {
                
                let groupFilesContainer = document.createElement('div');
                groupFilesContainer.classList.add('group-files-container');

                let windowGroupFilesModal = new Window({
                    title: 'Group\'s Files',
                    content: groupFilesContainer,
                    footer: '',
                    id: 'group-files-modal',
                    class: 'group-files-modal'/*,
                    style: {
                        width: '800px',
                        height: '700px'
                    }*/
                });

                let messages = response.data.data;
                
                messages.forEach(message => {

                    let messageBlock = new MessageBlock();

                    let groupFileBlock = messageBlock.content(message, window.currentUser);

                    groupFileBlock.addEventListener('click', async () => {

                        ScrollHandler.scrollToMessageByData(message.id);

                        windowModal.close();
                    });

                    groupFilesContainer.appendChild(groupFileBlock);

                });

                windowGroupFilesModal.setSubmitEvent(
                    () => {
                        windowGroupFilesModal.close();
                    }
                );

                windowGroupFilesModal.open();
                
            });
        });

        document.querySelector('#current-group-edit-button').addEventListener('click', (e) => {
            e.stopPropagation();

            axios.post(urls.group.get, {
                group_id: window.currentGroup.id
            })
            .then(response => {

                    let editGroupWindowBody = WindowCreateGroup.build(response.data.data.group);

                    let windowContainer = DOMHelper.makeObject('div', {
                        classes: ['edit-group-window-container']
                    });

                    // Submit button
                    let editGroupSubmitButton = DOMHelper.makeObject('button', {
                        classes: ['btn-hellmione', 'edit-group-submit-button'],
                        innerHTML: 'Save'
                    });

                    editGroupSubmitButton.addEventListener('click', (e) => {
                        e.preventDefault();

                        let formData = new FormData();
                        formData.append('id', window.currentGroup.id);

                        editGroupWindowBody.querySelectorAll('input[type="text"]').forEach(input => {
                            formData.append(input.name, input.value);
                        });

                        let profilePictureId = editGroupWindowBody.querySelector('input[name="profile_picture_id"]').value;
                        formData.append('profile_picture_id', profilePictureId);

                        axios
                            .post(urls.group.update, formData)
                            .then(response => {
                                windowModal.close();
                            })
                            .catch(error => {
                                console.error(error);
                            });
                    });

                    windowContainer.appendChild(editGroupWindowBody);
                    windowContainer.appendChild(editGroupSubmitButton);

                    let windowModal = new Window({
                        title: 'Edit Group',
                        content: windowContainer,
                        footer: '',
                        id: 'edit-group-modal',
                        class: 'edit-group-modal',
                        /*style: {
                            width: '600px',
                            height: '600px'
                        },*/
                        hasOKButton: false
                    });

                    windowModal.open();
                
            })
            .catch(error => {
                console.error(error);
            });
        });
    }

    static initGroupMessageSearch() {
        let searchInput = document.querySelector('#current-group-message-search');

        searchInput.addEventListener('keyup', (e) => {
            let searchValue = e.target.value;

            let messageDOMs = document.querySelectorAll('.message-list-container .message-container');

            if(searchValue == '') {

                document.querySelectorAll('.message-list-container .message-from-search').forEach(foundMessageDOM => {
                    
                    foundMessageDOM.remove();
                });

                messageDOMs.forEach(messageDOM => {
                    messageDOM.style.display = 'block';
                });

                DOMHelper.scrollToBottom('.message-list-container');

                return;
            }

            if(searchValue.length < 3) {
                return;
            }

            axios.post(window.hellmione.config.urls.message.search, {
                query: searchValue,
                group_id: window.currentGroup.id
            })
            .then(response => {

                let messages = response.data.data;
                
                //Previous found messages
                document.querySelectorAll('.message-list-container .message-from-search').forEach(foundMessageDOM => {
                    
                    foundMessageDOM.remove();
                });

                messageDOMs.forEach(messageDOM => {

                    messageDOM.style.display = 'none';
                });

                let messageTemplates = new MessageBlock();
                let searchRegex = new RegExp(searchValue, 'gi');

                messages.forEach(message => {

                    message.message = message.message.replace(searchRegex, '<span class="found-value">' + searchValue + '</span>');

                    document.querySelector('.message-list-container').appendChild(
                        messageTemplates.content(message, window.currentUser, currentUser, true, 0)
                    );

                    //Reactions
                    if(message.reactions != null)
                    {
                        message.reactions.forEach(rc => {
                            ReactionTemplates.reactionEvent(rc);
                        });
                    }
                });

            })
            .catch(error => {
                console.error(error);
            });
        });
    }
}