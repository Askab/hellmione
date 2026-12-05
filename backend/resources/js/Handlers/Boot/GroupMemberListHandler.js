import DOMHelper from "../../Helpers/DOMHelper";
import CommonHelper from "../../Helpers/CommonHelper";
import ProfileHandler from "../Profile/ProfileHandler";
import HellmioneConfig from "../../Config/HellmioneConfig";

export default class GroupMemberListHandler {

    groupMemberListContainer = null;

    constructor() {
        this.groupMemberListContainer = document.querySelector('.group-members-list');
    }

    init(group, groupCallList) {

        console.log('GroupMemberListHandler init groupCallList', groupCallList);

        if(this.groupMemberListContainer == null) {
            return;
        }

        this.groupMemberListContainer.innerHTML = '';
        this.groupMemberListContainer.setAttribute('data-group-id', group.id);

        /**
         * Member count
         */

        let groupMemberCountContainer = DOMHelper.makeObject('div', {
            classes: ['group-member-count-container']
        });

        let groupMemberCount = DOMHelper.makeObject('span', {
            classes: ['group-member-count'],
        });

        let groupMemberCountText = DOMHelper.makeObject('span', {
            classes: ['group-member-count-text'],
            innerHTML: group.members.length
        });

        let availableCount = group.members
            .filter(member => 
                member.status.id != HellmioneConfig.userStatusIds.offline && 
                member.status.id != HellmioneConfig.userStatusIds.invisible
            ).length;

        let availableGroupMemberCountText = DOMHelper.makeObject('span', {
            classes: ['group-member-count-text-available'],
            innerHTML: availableCount
        });

        groupMemberCount.innerHTML = 'Members: ' + groupMemberCountText.outerHTML + ' (Available: ' + availableGroupMemberCountText.outerHTML + ')';

        groupMemberCountContainer.appendChild(groupMemberCount);
        this.groupMemberListContainer.appendChild(groupMemberCountContainer);

        group.members.forEach(member => {

            let groupMemberContainer = DOMHelper.makeObject('div', {
                classes: ['group-member'],
                data: {
                    'user-id': member.id
                }
            });

            let groupUpperContainer = DOMHelper.makeObject('div', {
                classes: ['group-member-upper-container']
            });

            //Speaking icons
            let phoneIcon = DOMHelper.makeObject('i', {
                classes: ['fas', 'fa-phone', 'member-list-phone-icon'],
                style: "display: none;"
            });

            let speakingIcon = DOMHelper.makeObject('i', {
                classes: ['fas', 'fa-microphone', 'speaking-icon'],
                style: "color: rgb(46, 204, 113); opacity: 1; display: none;"
            });

            if(groupCallList != undefined && groupCallList.length > 0 && groupCallList.includes(member.id)) {
                groupMemberContainer.classList.add('speaking');

                if(window.voiceRoom != null) {
                    speakingIcon.style.display = 'block';
                }
                
                phoneIcon.style.display = 'block';
            }

            groupUpperContainer.appendChild(speakingIcon);
            groupUpperContainer.appendChild(phoneIcon);

            /**
             * ============= Profile picture =============
             */

            let groupMemberProfilePictureContainer = DOMHelper.makeObject('div', {
                classes: ['profile-picture-holder', 'group-member-profile-picture-holder']
            });

            groupMemberProfilePictureContainer.setAttribute('data-user-id', member.id);

            let groupMemberProfileImg = DOMHelper.makeObject('img', {
                classes: ['realtime-update-profile-picture'],
                src: CommonHelper.getImagePreviewUrl(member.profile_picture.file_id)
            });

            let profilePictureBorder = DOMHelper.makeObject('div', {
                classes: ['profile-picture-border']
            });

            if(member.profile_picture.border != null) {
                profilePictureBorder.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(member.profile_picture.border.file_id) + ')';
            }

            groupMemberProfilePictureContainer.appendChild(groupMemberProfileImg);
            groupMemberProfilePictureContainer.appendChild(profilePictureBorder);

            groupMemberProfilePictureContainer.addEventListener('click', (event) => {
                let profileHandler = new ProfileHandler();
                profileHandler.loadProfile(member.id);
            });

            groupUpperContainer.appendChild(groupMemberProfilePictureContainer);

            /**
             * ============= Profile picture end =============
             */

            /**
             * ============= Status
             */

            let groupMemberStatus = DOMHelper.makeObject('div', {
                classes: ['group-member-status'],
                data: {
                    'user-id': member.id
                }
            });

            if(member.status.id == HellmioneConfig.userStatusIds.offline) {
                groupMemberContainer.classList.add('group-member-status-offline');
            }

            let groupMemberStatusIcon = DOMHelper.makeObject('img', {
                classes: ['group-member-status-icon'],
                title: member.status.name,
                src: CommonHelper.getImagePreviewUrl(member.status.file_id)
            });

            groupMemberStatus.appendChild(groupMemberStatusIcon);

            groupUpperContainer.appendChild(groupMemberStatus);

            /**
             * ============= Status end
             */

            let groupMemberDataHolder = DOMHelper.makeObject('div', {
                classes: ['group-member-data-holder']
            });

            let groupMemberName = DOMHelper.makeObject('div', {
                classes: ['group-member-name'],
                innerHTML: member.html_name,
                data: {
                    'user-id': member.id
                }
            });

            groupMemberName.addEventListener('click', (event) => {
                let profileHandler = new ProfileHandler();
                profileHandler.loadProfile(member.id);
            });

            groupMemberDataHolder.appendChild(groupMemberName);
            groupUpperContainer.appendChild(groupMemberDataHolder);

            if(window.hellmione.screenSharing.groupId == group.id) {
                /**
                 * Video stream
                 */
                let backupVideo = document.body.querySelector(`.remote-video-${member.id}-group-${group.id}-backup`);
                let originalVideo = document.body.querySelector(`#remote-video-${member.id}`);

                if(originalVideo == null && backupVideo != null) {
                    let backupVideoClone = backupVideo.cloneNode(true);
                    backupVideoClone.id = 'remote-video-' + member.id;
                    backupVideoClone.srcObject = backupVideo.srcObject;

                    /**
                     * @todo REFACTOR THIS SHIT!!!
                     */
                    backupVideoClone.addEventListener('click', (streamVideoEvent) => {

                        if(backupVideoClone.parentElement.classList.contains('stream-video-container')){
                            streamVideoEvent.target.requestFullscreen();
                        } else {

                            let homeRightContainer = document.querySelector('.home-right-container');
                            let currentGroupHeaderContainer = document.querySelector(`.current-group-header-container`);
                            let streamVideoContainer = document.querySelector(`.stream-video-container`);

                            if(currentGroupHeaderContainer != null && streamVideoContainer == null){

                                let streamVideoContainer = document.createElement('div');
                                streamVideoContainer.classList.add('stream-video-container');
                                streamVideoContainer.appendChild(backupVideoClone);

                                homeRightContainer.appendChild(streamVideoContainer);
                                backupVideoClone.muted = false;

                                //Stream video controller
                                let streamVideoControllerContainer = document.createElement('div');
                                streamVideoControllerContainer.classList.add('stream-video-controller-container');

                                let streamVolumeInput = document.createElement('input');
                                streamVolumeInput.type = 'range';
                                streamVolumeInput.min = 0;
                                streamVolumeInput.max = 1;
                                streamVolumeInput.step = 0.01;
                                streamVolumeInput.value = 1;

                                //Volume in percent
                                let streamVolumeInputPercent = document.createElement('span');
                                streamVolumeInputPercent.classList.add('stream-volume-input-percent');
                                streamVolumeInputPercent.innerText = '100%';
                                streamVolumeInput.appendChild(streamVolumeInputPercent);

                                streamVolumeInput.addEventListener('input', () => {
                                    video.volume = streamVolumeInput.value;
                                    console.log(`📺 STREAMVolume: ${backupVideoClone.volume}`);
                                    streamVolumeInputPercent.innerText = `${streamVolumeInput.value * 100}%`;
                                });

                                //Mute button
                                let streamVideoControllerMuteButton = document.createElement('button');
                                streamVideoControllerMuteButton.classList.add('stream-video-controller-mute-button');
                                streamVideoControllerMuteButton.classList.add('btn-hellmione');

                                //Mute button icon
                                let streamVideoControllerMuteButtonIcon = document.createElement('i');
                                streamVideoControllerMuteButtonIcon.classList.add('fas');
                                streamVideoControllerMuteButtonIcon.classList.add('fa-volume-mute');
                                streamVideoControllerMuteButton.appendChild(streamVideoControllerMuteButtonIcon);

                                streamVideoControllerMuteButton.addEventListener('click', () => {
                                    video.muted = !video.muted;
                                    if (video.muted) {
                                        streamVideoControllerMuteButton.classList.add('muted');
                                        streamVideoControllerMuteButtonIcon.classList.remove('fa-volume-mute');
                                        streamVideoControllerMuteButtonIcon.classList.add('fa-volume-off');
                                        streamVolumeInputPercent.innerText = '0%';
                                    } else {
                                        streamVideoControllerMuteButton.classList.remove('muted');
                                        streamVideoControllerMuteButtonIcon.classList.remove('fa-volume-off');
                                        streamVideoControllerMuteButtonIcon.classList.add('fa-volume-mute');
                                        streamVolumeInputPercent.innerText = `${streamVolumeInput.value * 100}%`;
                                    }
                                });

                                //Close button
                                let streamVideoControllerCloseButton = document.createElement('button');
                                streamVideoControllerCloseButton.classList.add('stream-video-controller-close-button');
                                streamVideoControllerCloseButton.classList.add('btn-hellmione');

                                streamVideoControllerCloseButton.addEventListener('click', () => {
                                    let currentPeerObject = document.querySelector(`.group-member[data-user-id="${member.id}"]`);

                                    backupVideoClone.muted = true;

                                    if (currentPeerObject) {
                                        currentPeerObject.querySelector('.group-member-upper-container').appendChild(backupVideoClone);
                                        console.log('big stream closed: ', currentPeerObject.querySelector('.group-member-upper-container'));
                                    }

                                    streamVideoContainer.remove();
                                });

                                //Close button icon
                                let streamVideoControllerCloseButtonIcon = document.createElement('i');
                                streamVideoControllerCloseButtonIcon.classList.add('fas');
                                streamVideoControllerCloseButtonIcon.classList.add('fa-times');
                                streamVideoControllerCloseButton.appendChild(streamVideoControllerCloseButtonIcon);

                                streamVideoControllerContainer.appendChild(streamVolumeInput);
                                streamVideoControllerContainer.appendChild(streamVideoControllerMuteButton);
                                streamVideoControllerContainer.appendChild(streamVolumeInputPercent);
                                streamVideoControllerContainer.appendChild(streamVideoControllerCloseButton);
                                streamVideoContainer.appendChild(streamVideoControllerContainer);
                                //Append after header container
                                homeRightContainer.insertBefore(streamVideoContainer, currentGroupHeaderContainer.nextElementSibling);
                            } else if(streamVideoContainer != null){
                                streamVideoContainer.style.display = 'flex';
                                backupVideoClone.style.display = 'none';
                            }
                        }
                    });

                    groupUpperContainer.appendChild(backupVideoClone);
                    backupVideoClone.style.display = 'flex';
                    backupVideo.style.display = 'none';
                    backupVideoClone.play();
                } else if (originalVideo != null) {

                    let streamVideoContainer = document.querySelector(`.stream-video-container`);

                    if(streamVideoContainer != null){
                        streamVideoContainer.prepend(originalVideo);
                    } else {
                        originalVideo.muted = true;
                        groupUpperContainer.appendChild(originalVideo);
                    }

                    if(backupVideo != null){
                        backupVideo.remove();
                    }

                    /**
                     * @todo REFACTOR THIS SHIT!!!
                     */
                    originalVideo.addEventListener('click', (streamVideoEvent) => {

                        if(originalVideo.parentElement.classList.contains('stream-video-container') && streamVideoContainer != null){
                            streamVideoEvent.target.play();
                            streamVideoEvent.target.requestFullscreen();
                        } else {

                            let homeRightContainer = document.querySelector('.home-right-container');
                            let currentGroupHeaderContainer = document.querySelector(`.current-group-header-container`);
                            let streamVideoContainer = document.querySelector(`.stream-video-container`);

                            if(currentGroupHeaderContainer != null && streamVideoContainer == null){

                                let streamVideoContainer = document.createElement('div');
                                streamVideoContainer.classList.add('stream-video-container');
                                streamVideoContainer.appendChild(originalVideo);

                                /*homeRightContainer.appendChild(streamVideoContainer);*/
                                originalVideo.muted = false;

                                //Stream video controller
                                let streamVideoControllerContainer = document.createElement('div');
                                streamVideoControllerContainer.classList.add('stream-video-controller-container');

                                let streamVolumeInput = document.createElement('input');
                                streamVolumeInput.type = 'range';
                                streamVolumeInput.min = 0;
                                streamVolumeInput.max = 1;
                                streamVolumeInput.step = 0.01;
                                streamVolumeInput.value = 1;

                                //Volume in percent
                                let streamVolumeInputPercent = document.createElement('span');
                                streamVolumeInputPercent.classList.add('stream-volume-input-percent');
                                streamVolumeInputPercent.innerText = '100%';
                                streamVolumeInput.appendChild(streamVolumeInputPercent);

                                streamVolumeInput.addEventListener('input', () => {
                                    originalVideo.volume = streamVolumeInput.value;
                                    console.log(`📺 STREAMVolume: ${originalVideo.volume}`);
                                    streamVolumeInputPercent.innerText = `${streamVolumeInput.value * 100}%`;
                                });

                                //Mute button
                                let streamVideoControllerMuteButton = document.createElement('button');
                                streamVideoControllerMuteButton.classList.add('stream-video-controller-mute-button');
                                streamVideoControllerMuteButton.classList.add('btn-hellmione');

                                //Mute button icon
                                let streamVideoControllerMuteButtonIcon = document.createElement('i');
                                streamVideoControllerMuteButtonIcon.classList.add('fas');
                                streamVideoControllerMuteButtonIcon.classList.add('fa-volume-mute');
                                streamVideoControllerMuteButton.appendChild(streamVideoControllerMuteButtonIcon);

                                streamVideoControllerMuteButton.addEventListener('click', () => {
                                    originalVideo.muted = !originalVideo.muted;
                                    if (originalVideo.muted) {
                                        streamVideoControllerMuteButton.classList.add('muted');
                                        streamVideoControllerMuteButtonIcon.classList.remove('fa-volume-mute');
                                        streamVideoControllerMuteButtonIcon.classList.add('fa-volume-off');
                                        streamVolumeInputPercent.innerText = '0%';
                                    } else {
                                        streamVideoControllerMuteButton.classList.remove('muted');
                                        streamVideoControllerMuteButtonIcon.classList.remove('fa-volume-off');
                                        streamVideoControllerMuteButtonIcon.classList.add('fa-volume-mute');
                                        streamVolumeInputPercent.innerText = `${streamVolumeInput.value * 100}%`;
                                    }
                                });

                                //Close button
                                let streamVideoControllerCloseButton = document.createElement('button');
                                streamVideoControllerCloseButton.classList.add('stream-video-controller-close-button');
                                streamVideoControllerCloseButton.classList.add('btn-hellmione');

                                streamVideoControllerCloseButton.addEventListener('click', () => {
                                    let currentPeerObject = document.querySelector(`.group-member[data-user-id="${member.id}"]`);

                                    originalVideo.muted = true;

                                    if (currentPeerObject) {
                                        currentPeerObject.querySelector('.group-member-upper-container').appendChild(originalVideo);
                                        console.log('big stream closed: ', currentPeerObject.querySelector('.group-member-upper-container'));
                                    }

                                    streamVideoContainer.remove();
                                });

                                //Close button icon
                                let streamVideoControllerCloseButtonIcon = document.createElement('i');
                                streamVideoControllerCloseButtonIcon.classList.add('fas');
                                streamVideoControllerCloseButtonIcon.classList.add('fa-times');
                                streamVideoControllerCloseButton.appendChild(streamVideoControllerCloseButtonIcon);

                                streamVideoControllerContainer.appendChild(streamVolumeInput);
                                streamVideoControllerContainer.appendChild(streamVideoControllerMuteButton);
                                streamVideoControllerContainer.appendChild(streamVolumeInputPercent);
                                streamVideoControllerContainer.appendChild(streamVideoControllerCloseButton);
                                streamVideoContainer.appendChild(streamVideoControllerContainer);
                                //Append after header container
                                homeRightContainer.insertBefore(streamVideoContainer, currentGroupHeaderContainer.nextElementSibling);

                            } else if(streamVideoContainer != null){
                                streamVideoContainer.style.display = 'flex';
                                originalVideo.style.display = 'none';
                            }
                        }
                    });
                }
            }

            //Call controls
            if(member.id != window.currentUser.id) {

                let groupMemberVolumePopover = DOMHelper.makeObject('div', {
                    classes: ['volume-popover']
                });

                let volumeIcon = DOMHelper.makeObject('i', {
                    classes: ['fas', 'fa-volume-up'],
                    styles: "cursor: pointer;",
                    //onclick: "window.voiceRoom.toggleLocalMute(" + member.id + ");"
                });

                volumeIcon.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.voiceRoom.toggleLocalMute(member.id);
                });

                groupMemberVolumePopover.appendChild(volumeIcon);

                let volumeInput = DOMHelper.makeObject('input', {
                    classes: ['user-volume-slider'],
                    type: 'range',
                    min: 0,
                    max: 3,
                    step: 0.1,
                    value: 1,
                    //oninput: "window.voiceRoom.setLocalVolume(" + member.id + ", this.value);"
                });

                volumeInput.addEventListener('input', (e) => {
                    e.preventDefault();
                    window.voiceRoom.setUserBoost(member.id, e.target.value);
                });

                groupMemberVolumePopover.appendChild(volumeInput);

                let boostLabel = DOMHelper.makeObject('span', {
                    classes: ['boost-label'],
                    innerHTML: '100%'
                });

                groupMemberVolumePopover.appendChild(boostLabel);

                groupMemberContainer.appendChild(groupMemberVolumePopover);   
            }

            groupMemberContainer.appendChild(groupUpperContainer);

            this.groupMemberListContainer.appendChild(groupMemberContainer);
        });
    }

    typing(data) {

        let groupMemberContainer = document.querySelector(`.group-member[data-user-id="${data.user.id}"]`);

        if(groupMemberContainer == null) {
            return;
        }

        let typingIcon = DOMHelper.makeObject('i', {
            classes: ['fas', 'fa-feather', 'typing-icon']
        });

        if(data.typing == true) {

            if(groupMemberContainer.querySelector('.typing-icon') == null) {
                groupMemberContainer.prepend(typingIcon);    
            }

            //Message list container
            let messageListContainer = document.querySelector('.message-list-container');

            if(messageListContainer.querySelector(`.user-is-typing-container[data-user-id="${data.user.id}"]`) == null) {

                let userIsTypingContainer = DOMHelper.makeObject('div', {
                    classes: ['user-is-typing-container'],
                    data: {
                        'user-id': data.user.id
                    }
                });

                let userIsTypingText = DOMHelper.makeObject('div', {
                    classes: ['user-is-typing-text'],
                    innerHTML: data.user.html_name + ' is typing...'
                });

                userIsTypingContainer.appendChild(typingIcon);
                userIsTypingContainer.appendChild(userIsTypingText);
                messageListContainer.appendChild(userIsTypingContainer);
            }

            messageListContainer.scrollTop = messageListContainer.scrollHeight;

            setTimeout(() => {

                if(groupMemberContainer.querySelector('.typing-icon') != null) {
                    groupMemberContainer.querySelector('.typing-icon').remove();
                }

                if(messageListContainer.querySelector(`.user-is-typing-container[data-user-id="${data.user.id}"]`) != null) {
                    messageListContainer.querySelector(`.user-is-typing-container[data-user-id="${data.user.id}"]`).remove();
                }
                
            }, 4000);
            
        }
    }
}