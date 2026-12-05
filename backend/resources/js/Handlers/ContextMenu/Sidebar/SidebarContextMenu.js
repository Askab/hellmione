import axios from 'axios';
import RefreshHandler from '../../Refresh/RefreshHandler';
import Window from '../../../UI/Window/Common/Window';
import WindowMuteGroup from '../../../UI/Window/Templates/Group/WindowMuteGroup';
import DateHelper from '../../../Helpers/DateHelper';

export default class SidebarContextMenu {

    contextMenu = null;
    urls = {};

    constructor(contextMenu) {
        this.contextMenu = contextMenu;
        this.urls = window.hellmione.config.urls.group;
    }

    init(){

        //If I click anywhere that is not this contextmenu, then close this contextmenu
        document.addEventListener('click', (e) => {

            if(e.target != this.contextMenu) {
                this.contextMenu.style.display = 'none';
            }
        })

        document.querySelectorAll('.group-container-link').forEach(groupContainer => {

            if(groupContainer == null) {
                return;
            }

            this.assignEvenTo(groupContainer);
        });

        if(this.contextMenu != null) {
            
            this.contextMenu.querySelectorAll('button').forEach(button => {

                button.addEventListener('click', (e) => {
                    const action = e.currentTarget.dataset.action;

                    console.log(action);

                    if(action === 'pin') {
                        this.handlePin();
                    } else if(action === 'mute') {
                        this.handleMute(button);
                    }

                    this.contextMenu.style.display = 'none';
                });
            });
        }
    }

    assignEvenTo(groupContainer) {

        groupContainer.addEventListener('contextmenu', (e) => {
            e.preventDefault();

            const groupId = groupContainer.getAttribute('data-id');
            this.contextMenu.setAttribute('data-id', groupId);

            const pinnedAt = groupContainer.getAttribute('data-pinned');
            this.contextMenu.setAttribute('data-pinned', pinnedAt);

            const mutedUntil = groupContainer.getAttribute('data-muted-until');
            this.contextMenu.setAttribute('data-muted-until', mutedUntil);

            //Load name
            let groupName = groupContainer.querySelector('.sidebar-user-name').innerHTML;
            this.contextMenu.querySelector('.group-name').innerHTML = groupName;
            
            //Pin
            let pinButton = this.contextMenu.querySelector('button[data-action="pin"]');
            if(groupContainer.getAttribute('data-pinned') > 0) {
                pinButton.querySelector('span').textContent = 'Unpin';
            } else {
                pinButton.querySelector('span').textContent = 'Pin';
            }

            //Mute
            let muteButton = this.contextMenu.querySelector('button[data-action="mute"]');

            if(groupContainer.getAttribute('data-muted-until') > 0) {
                let mutedUntilDate = new Date(Number(mutedUntil));

                //If the muted until date bigger than 100 years
                if(mutedUntilDate.getFullYear() > new Date().getFullYear() + 100) {

                    muteButton.querySelector('span').textContent = 'Unmute (Muted forever)';
                } else {
                    muteButton.querySelector('span').textContent = 'Unmute (Muted until: ' + DateHelper.getMutedUntilDateString(mutedUntil)  +')';
                }
                
            } else {
                muteButton.querySelector('span').textContent = 'Mute';
            }

            this.contextMenu.style.display = 'flex';
            this.contextMenu.style.top = `${e.clientY}px`;
            this.contextMenu.style.left = `${e.clientX}px`;
        });
    }
    handlePin() {

        let groupId = this.contextMenu.getAttribute('data-id');
        let pinnedAt = this.contextMenu.getAttribute('data-pinned');

        axios
            .post(this.urls.pinToSidebar, {
                group_id: groupId,
                pin: pinnedAt > 0 ? false : true
            })
            .then(response => {
                
                let groupContainer = document.querySelector(`.group-container-link[data-id="${groupId}"]`);
                let pinButton = this.contextMenu.querySelector('button[data-action="pin"]');
                
                if(response.data.data.status == 'pinned') {
                    groupContainer.setAttribute('data-pinned', new Date().getTime());
                    pinButton.querySelector('span').textContent = 'Unpin';
                    let pinnedIcon = document.createElement('i');
                    pinnedIcon.classList.add('fas', 'fa-thumbtack');
                    groupContainer.querySelector('.group-card-name').prepend(pinnedIcon);
                } else {
                    groupContainer.setAttribute('data-pinned', 0);
                    pinButton.querySelector('span').textContent = 'Pin';
                    let pinnedIcon = groupContainer.querySelector('.fa-thumbtack');
                    if(pinnedIcon !== null) {
                        pinnedIcon.remove();
                    }
                }

                let refreshHandler = new RefreshHandler();
                refreshHandler.refreshGroupSidebarOrder();

            }).catch(error => {
                console.log(error);
            });
    }

    handleMute(button) {
        let groupId = this.contextMenu.getAttribute('data-id');
        let mutedUntil = this.contextMenu.getAttribute('data-muted-until');

        if(mutedUntil > 0){

            axios
                .post(this.urls.mute, {
                    group_id: groupId,
                    interval: 0
                })
                .then(response => {
                    let groupSidebarCard = document.querySelector(`.group-container-link[data-id="${groupId}"]`);
                    groupSidebarCard.setAttribute('data-muted-until', 0);
                    groupSidebarCard.classList.remove('group-muted');

                    button.querySelector('span').textContent = 'Mute';
                })
                .catch(error => {
                    console.log(error);
                });

        } else {

            let muteWindowContent = WindowMuteGroup.build(groupId, mutedUntil);

            let muteWindow = new Window({
                title: 'Mute user',
                content: muteWindowContent,
                footer: '',
                id: 'mute-window-modal',
                class: 'mute-window-modal',
                style: {
                    width: '400px',
                    height: '700px'
                },
                hasOKButton: false
            });

            muteWindow.open();
        }
    }
}