export default class GroupMuteHandler {

    static assignMuteButtonEvent(button) {

        button.addEventListener('click', () => {

            let mutedUntilMinutes = button.dataset.minutes;
            let groupId = button.dataset.id;

            axios.post(window.hellmione.config.urls.group.mute, {
                group_id: groupId,
                interval: mutedUntilMinutes
            })
            .then(response => {

                let groupSidebarCard = document.querySelector(`.group-container-link[data-id="${groupId}"]`);
                let contextMenu = document.querySelector('#context-menu-sidebar');
                let muteButton = contextMenu.querySelector('button[data-action="mute"]');

                if(response.data.data.interval == 0){
                    //Unmuted, so set the button tag to "Mute"
                    muteButton.querySelector('span').textContent = 'Mute';
                    groupSidebarCard.setAttribute('data-muted-until', 0);
                    groupSidebarCard.classList.remove('group-muted');
                } else {
                    //Muted, so set the button tag to "Unmute"
                    muteButton.querySelector('span').textContent = 'Unmute';
                    groupSidebarCard.setAttribute('data-muted-until', (new Date().getTime() + (mutedUntilMinutes * 60 * 1000)));
                    groupSidebarCard.classList.add('group-muted');
                }
            })
            .catch(error => {
                console.log(error);
            });

            document.querySelector('#mute-window-modal').remove();
            document.querySelector('.blurred-window-background').remove();
        });
    }
}