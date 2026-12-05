import HellmioneConfig from "../../../Config/HellmioneConfig";
import CommonHelper from "../../../Helpers/CommonHelper";

export default class User {

    statusUpdated(data) {
        console.log('status updated', data);

        if(window.currentUser != null && data.user_id == window.currentUser.id) {
            window.currentUser.status = data.status;

            document.querySelector('.user-status-img-ctr img').src 
                = CommonHelper.getImagePreviewUrl(data.status_file_id);
        }

        document.querySelectorAll(`.user-status-global[data-user-id="${data.user_id}"]`).forEach(element => {

            element.src = (CommonHelper.getImagePreviewUrl(data.status_file_id));
        });

        document.querySelectorAll(`.group-member-status[data-user-id="${data.user_id}"]`).forEach(element => {

            let img = element.querySelector('img');
            img.src = (CommonHelper.getImagePreviewUrl(data.status_file_id));

            img.title = data.status_name;
        });

        //If the member went offline, then put them to the end of the list
        if(data.status_id == HellmioneConfig.userStatusIds.offline || data.status_id == HellmioneConfig.userStatusIds.invisible) {

            let groupMemberCountTextAvailable = document.querySelector('.group-member-count-text-available');

            if(groupMemberCountTextAvailable != null) {

                let availableCount = parseInt(groupMemberCountTextAvailable.innerHTML);

                if(availableCount == 0) {
                    return;
                }
                
                groupMemberCountTextAvailable.innerHTML = availableCount - 1;
            }

            document.querySelectorAll(`.group-member[data-user-id="${data.user_id}"]`).forEach(element => {
                element.classList.add('group-member-status-offline');

                element.parentNode.appendChild(element);
            });
        } else {

            document.querySelectorAll(`.group-member[data-user-id="${data.user_id}"]`).forEach(element => {

                if(element.classList.contains('group-member-status-offline')) {
                    element.classList.remove('group-member-status-offline');

                    let groupMemberCountTextAvailable = document.querySelector('.group-member-count-text-available');

                    if(groupMemberCountTextAvailable != null) {

                        let availableCount = parseInt(groupMemberCountTextAvailable.innerHTML);
                        groupMemberCountTextAvailable.innerHTML = availableCount + 1;
                    }

                    element.parentNode.firstChild.after(element);
                }
            });
        }
    }

    updated(data) {

        let userNameArray = [
            "message-username",
            "pinned-by-username",
            "current-group-name",
            "group-sidebar-name",
            "sidebar-user-name",
            "group-member-name",
            "message-read-by-user-username"
        ];

        let titleNameArray = [
            "group-card-title",
            "message-title"
        ];

        document.querySelectorAll(`.profile-picture-holder[data-user-id="${data.id}"]`).forEach(element => {

            console.log(data.profile_picture);

            element.querySelector('img').src = CommonHelper.getImagePreviewUrl(data.profile_picture.file_id);

            //Border
            if(data.profile_picture.border != null) {

                let borderContainer = element.querySelector('.profile-picture-border');

                if(borderContainer == null){
                    borderContainer = document.createElement('div');
                    borderContainer.classList.add('profile-picture-border');

                    element.appendChild(borderContainer);
                }

                borderContainer.style.backgroundImage = 'url(' + CommonHelper.getImagePreviewUrl(data.profile_picture.border.file_id) + ')';
            } else {

                let BorderElement = element.querySelector('.profile-picture-border');

                if(BorderElement == null) {
                    return;
                }

                BorderElement.remove();
            }
        });

        //Usernames
        userNameArray.forEach(element => {

            document.querySelectorAll(`.${element}[data-user-id="${data.id}"]`).forEach(element => {

                if(data.html_name == null) {
                    return;
                }
                
                if(element.innerHTML == data.html_name) {
                    return;
                }

                if(element) {
                    element.innerHTML = data.html_name;
                }
                
            });
        });

        //titles
        titleNameArray.forEach(element => {

            document.querySelectorAll(`.${element}[data-user-id="${data.id}"]`).forEach(element => {

                if(data.title == null) {
                    return;
                }
                
                if(element.innerHTML == data.title) {
                    return;
                }

                if(element) {
                    element.innerHTML = data.title;
                }
                
            });
        });

        console.log('user updated', data);
    }

    friendRequest(data) {
        
        let badge = document.querySelector('.nav-badge-friend-request-count');

        console.log(badge);

        if(badge == null) {
            return;
        }

        badge.style.display = 'block';
        badge.innerHTML = parseInt(badge.innerHTML) + 1;

        let addFriendsWindow = document.querySelector('#add-friends-modal');

        if(addFriendsWindow != null) {
            
            addFriendsWindow.remove();
            document.querySelector('.blurred-window-background').remove();
            document.querySelector('#nav-add-friends').click();
        }
    }
}