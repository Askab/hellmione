import axios from "axios";
import SettingsHandler from '../Settings/SettingsHandler.js';
import CommonHelper from '../../Helpers/CommonHelper.js';

import { Fancybox } from "@fancyapps/ui/dist/fancybox/";

export default class UserBarHandler {

    userBar = null;

    constructor() {
        this.userBar = document.querySelector('.current-user-container');
    }

    init(userStatuses) {

        //Profile picture
        let profilePicture = this.userBar.querySelector('.user-bar-profile-picture img');
        profilePicture.src = CommonHelper.getImagePreviewUrl(window.currentUser.profile_picture.file_id);
        this.userBar.querySelector('.user-bar-profile-picture').setAttribute('data-user-id', window.currentUser.id);

        if(window.currentUser.profile_picture.border != null) {
            let profilePictureBorder = this.userBar.querySelector('.user-bar-profile-picture .profile-picture-border');
            profilePictureBorder.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(window.currentUser.profile_picture.border.file_id) + ')';
        }

        //Profile picture Fancybox click event
        this.userBar.querySelector('.user-bar-profile-picture').addEventListener('click', () => {
            Fancybox.show([
                {
                    src: profilePicture.src,
                }
            ]);
        });

        //Current user current status
        this.userBar.querySelector('.user-status-img-ctr img').src = CommonHelper.getImagePreviewUrl(window.currentUser.status.file_id);

        //Current user name
        this.userBar.querySelector('.current-user-name').innerHTML = window.currentUser.html_name ?? window.currentUser.name;

        //Current user title
        if(window.currentUser.title != null) {
            
            this.userBar.querySelector('.current-user-title').style.display = 'flex';
            this.userBar.querySelector('.current-user-title .message-title').innerHTML = '&nbsp;' + window.currentUser.title + '&nbsp;';
        }

        //Current user status
        this.userBar.querySelector('.current-user-status-text').innerHTML = window.currentUser.status_text;

        //Load User Statuses
        let statusMenu = document.querySelector('#statusMenu');

        userStatuses.forEach(status => {

            let statusItem = document.createElement('div');
            statusItem.classList.add('status-item');
            statusItem.setAttribute('data-id', status.id);
            statusItem.innerHTML = '<img src="' + CommonHelper.getImagePreviewUrl(status.file_id) + '" alt=""> <span>' + status.name + '</span>';

            statusItem.addEventListener('click', (e) => {
                e.stopPropagation();
                axios
                    .get(window.hellmione.config.urls.user.setStatus.replace(/(?:0+)$/, status.id))
                    .then(response => {
                        document.querySelector('.user-status-img-ctr img').src = CommonHelper.getImagePreviewUrl(response.data.data.status.file_id);
                        document.querySelector('.user-status-img-ctr img').parentNode.title = response.data.data.status.name;

                        window.currentUser.status = response.data.data.status;                        
                    });

                statusMenu.style.display = 'none';
            });

            statusMenu.appendChild(statusItem);
        });

        //Load settings
        let muteButton = this.userBar.querySelector('#user-bar-mute-button');
        let deafenButton = this.userBar.querySelector('#user-bar-deafen-button');

        muteButton.classList.toggle('mute-active', window.currentUser.settings.isMuted == 1);
        deafenButton.classList.toggle('deafen-active', window.currentUser.settings.isDeafened == 1);

        if(window.currentUser.settings.isMuted == 1) {

            muteButton.querySelector('i').classList.remove('fa-microphone');
            muteButton.querySelector('i').classList.add('fa-microphone-slash');
        } else {

            muteButton.querySelector('i').classList.remove('fa-microphone-slash');
            muteButton.querySelector('i').classList.add('fa-microphone');
        }

        if(window.currentUser.settings.isDeafened == 1) {

            deafenButton.querySelector('i').classList.remove('fa-volume-up');
            deafenButton.querySelector('i').classList.add('fa-volume-mute');
            
        } else {

            deafenButton.querySelector('i').classList.remove('fa-volume-mute');
            deafenButton.querySelector('i').classList.add('fa-volume-up');
        }

        if(window.voiceRoom) {
            window.voiceRoom.refreshUserSettings();
        }

        // Mute button
        this.userBar.querySelector('#user-bar-mute-button').addEventListener('click', (e) => {

            e.preventDefault();

            let muteButton = this.userBar.querySelector('#user-bar-mute-button');
            muteButton.classList.toggle('mute-active');
            
            let isMuted = muteButton.classList.contains('mute-active');

            axios.post(window.hellmione.config.urls.user.settings, { key: "isMuted", value: (isMuted ? 1 : 0) });
            window.currentUser.settings.isMuted = isMuted;
            
            if(window.voiceRoom) {
                window.voiceRoom.toggleMute();
            }

            if (isMuted) {

                muteButton.querySelector('i').classList.remove('fa-microphone');
                muteButton.querySelector('i').classList.add('fa-microphone-slash');
            } else {

                muteButton.querySelector('i').classList.remove('fa-microphone-slash');
                muteButton.querySelector('i').classList.add('fa-microphone');
            }
        });

        // Deafen button
        this.userBar.querySelector('#user-bar-deafen-button').addEventListener('click', (e) => {

            e.preventDefault();

            let deafenButton = this.userBar.querySelector('#user-bar-deafen-button');
            let muteButton = this.userBar.querySelector('#user-bar-mute-button');
            deafenButton.classList.toggle('deafen-active');

            let isDeafened = deafenButton.classList.contains('deafen-active');
            let isMuted = muteButton.classList.contains('mute-active');

            if ((isDeafened && !isMuted) || (!isDeafened && isMuted)) {
                muteButton.click();
            }

            isMuted = muteButton.classList.contains('mute-active');

            window.currentUser.settings.isDeafened = isDeafened;
            window.currentUser.settings.isMuted = isMuted;

            axios.post(window.hellmione.config.urls.user.settings, { key: "isDeafened", value: (isDeafened ? 1 : 0) });
            axios.post(window.hellmione.config.urls.user.settings, { key: "isMuted", value: (isMuted ? 1 : 0) });

            if(window.voiceRoom) {
                window.voiceRoom.toggleDeafen();
            }

            if (isDeafened) {

                deafenButton.querySelector('i').classList.remove('fa-volume-up');
                deafenButton.querySelector('i').classList.add('fa-volume-mute');
            } else {

                deafenButton.querySelector('i').classList.remove('fa-volume-mute');
                deafenButton.querySelector('i').classList.add('fa-volume-up');
            }
        });

        // Settings button
        this.userBar.querySelector('#user-bar-settings-button').addEventListener('click', (e) => {
            e.preventDefault();

            let settingsHandler = new SettingsHandler();
            settingsHandler.menu();
        });
    }
}