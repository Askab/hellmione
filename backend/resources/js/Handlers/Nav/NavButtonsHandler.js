import Window from '/resources/js/UI/Window/Common/Window.js';
import WindowFriends from '../../UI/Window/Templates/User/WindowFriends';
import WindowPendingFriends from '../../UI/Window/Templates/User/WindowPendingFriends';
import WindowGroups from '../../UI/Window/Templates/Group/WindowGroups';
import WindowCreateGroup from '../../UI/Window/Templates/Group/WindowCreateGroup';
import WindowUserFiles from '../../UI/Window/Templates/User/WindowUserFiles';
import DOMHelper from '/resources/js/Helpers/DOMHelper';
import GroupEventHandler from '/resources/js/Handlers/Group/GroupEventHandler';
import axios from "axios";

export default class NavButtonsHandler {

    constructor() {
        this.container = document.querySelector('.nav-button-container');
        this.urls = window.hellmione.config.urls;
    }

    init() {

        let navAddFriendsButton = this.container.querySelector('#nav-add-friends');
        let navFriendsButton = this.container.querySelector('#nav-friends');
        let navGroupsButton = document.querySelector('#nav-groups');
        let navCreateGroupButton = document.querySelector('#nav-create-group');
        let navUserFilesButton = this.container.querySelector('#nav-user-files');

        navAddFriendsButton.addEventListener('click', (e) => {
            e.preventDefault();

            axios
                .post(this.urls.user.pendingFriends)
                .then(response => {

                    let addFriendsWindowBody = WindowPendingFriends.build(response.data.data);

                    let windowModal = new Window({
                        title: 'Add friends',
                        content: addFriendsWindowBody,
                        footer: '',
                        id: 'add-friends-modal',
                        class: 'add-friends-modal',
                        hasOKButton: false
                    });

                    windowModal.open();
                    
                })
                .catch(error => {
                    console.error(error);
                });
        });

        navFriendsButton.addEventListener('click', (e) => {
            e.preventDefault();

            axios
                .post(this.urls.user.friends)
                .then(response => {

                    let friendsWindowBody = WindowFriends.build(response.data.data, 'button');

                    let windowModal = new Window({
                        title: 'Friends',
                        content: friendsWindowBody,
                        footer: '',
                        id: 'friends-modal',
                        class: 'friends-modal',
                        /*style: {
                            width: '60%',
                            height: '800px'
                        },*/
                        hasOKButton: false
                    });

                    windowModal.open();
                    
                })
                .catch(error => {
                    console.error(error);
                });
        });

        navGroupsButton.addEventListener('click', (e) => {
            e.preventDefault();

            axios
                .post(this.urls.group.all)
                .then(response => {

                    let groupWindowBody = WindowGroups.build(response.data.data.groups);

                    let windowModal = new Window({
                        title: 'Groups',
                        content: groupWindowBody,
                        footer: '',
                        id: 'groups-modal',
                        class: 'groups-modal',
                        /*style: {
                            width: '60%',
                            height: '800px'
                        },*/
                        hasOKButton: false
                    });

                    windowModal.open();
                })
                .catch(error => {
                    console.error(error);
                });
        });

        navCreateGroupButton.addEventListener('click', (e) => {
            e.preventDefault();

            axios
                .post(this.urls.user.friends)
                .then(response => {

                    let friendsWindowBody = WindowFriends.build(response.data.data, 'checkbox');
                    let createGroupWindowBody = WindowCreateGroup.build();

                    let windowContainer = DOMHelper.makeObject('div', {
                        classes: ['create-group-window-container']
                    });

                    // Submit button
                    let createGroupSubmitButton = DOMHelper.makeObject('button', {
                        classes: ['btn-hellmione', 'create-group-submit-button'],
                        innerHTML: 'Create Group'
                    });

                    createGroupSubmitButton.addEventListener('click', (e) => {
                        e.preventDefault();

                        let formData = new FormData();
                        createGroupWindowBody.querySelectorAll('input[type="text"]').forEach(input => {
                            formData.append(input.name, input.value);
                        });

                        friendsWindowBody.querySelectorAll('input[type="checkbox"]').forEach(input => {
                            if(input.checked){
                                formData.append('member_id[]', input.value);
                            }
                        });

                        let profilePictureId = createGroupWindowBody.querySelector('input[name="profile_picture_id"]').value;
                        formData.append('profile_picture_id', profilePictureId);

                        axios
                            .post(this.urls.group.create, formData)
                            .then(response => {
                                GroupEventHandler.loadGroup(response.data.data.group, response.data.data.users_in_call, true);
                                windowModal.close();
                            })
                            .catch(error => {
                                console.error(error);
                            });
                    });

                    windowContainer.appendChild(createGroupWindowBody);
                    windowContainer.appendChild(friendsWindowBody);
                    windowContainer.appendChild(createGroupSubmitButton);

                    let windowModal = new Window({
                        title: 'Create Group',
                        content: windowContainer,
                        footer: '',
                        id: 'create-group-modal',
                        class: 'create-group-modal',
                        /*style: {
                            width: '60%',
                            height: '1000px'
                        },*/
                        hasOKButton: false
                    });

                    windowModal.open();
                    
                })
                .catch(error => {
                    console.error(error);
                });

        });

        navUserFilesButton.addEventListener('click', (e) => {
            e.preventDefault();

            axios
                .post(this.urls.user.files)
                .then(response => {

                    let userFilesWindowBody = WindowUserFiles.build(response.data.data.files);

                    let windowModal = new Window({
                        title: 'User Files',
                        content: userFilesWindowBody,
                        footer: '',
                        id: 'user-files-modal',
                        class: 'user-files-modal',
                        /*style: {
                            width: '60%',
                            height: '800px'
                        },*/
                        hasOKButton: false
                    });

                    windowModal.open();
                })
                .catch(error => {
                    console.error(error);
                });
        });

        //Group action button show (Only in mobile)
        document.querySelector('#current-group-show-action-buttons').addEventListener('click', (e) => {
            e.preventDefault();

            let actionButtons = document.querySelector('.current-group-action-buttons');

            if(actionButtons.style.display == 'flex'){
                actionButtons.style.display = 'none';
            } else {
                actionButtons.style.display = 'flex';
            }
        });
    }
}