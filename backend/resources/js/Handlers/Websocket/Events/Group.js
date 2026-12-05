import CommonHelper from "../../../Helpers/CommonHelper";

export default class Group {
    constructor() {}

    updated(data) {
        console.log('group updated', data);

        data = data.updated_data;

        let groupNameTags = [
            '.group-container[data-id="{id}"] .group-card-name'
        ];

        let groupTitleTags = [
            '.group-container[data-id="{id}"] .group-card-title-name',
            '.current-group-title .message-title'
        ];

        document.querySelectorAll('.profile-picture-holder[data-group-id="' + data.id + '"] img').forEach(element => {
            element.src = CommonHelper.getImagePreviewUrl(data.profile_picture_id);
        });

        groupNameTags.forEach(tag => {
            document.querySelectorAll(tag.replace('{id}', data.id)).forEach(element => {

                let groupUnreadCount = element.querySelector('.group-card-unread-count');

                if(groupUnreadCount !== null) {
                    let groupUnreadCountOuterHTML = groupUnreadCount.outerHTML;
                    groupUnreadCount.innerHTML = data.unread_count;

                    element.innerHTML = groupUnreadCountOuterHTML + data.name;
                } else {
                    element.innerHTML = data.name;
                }
                
            });
        });

        groupTitleTags.forEach(tag => {
            document.querySelectorAll(tag.replace('{id}', data.id)).forEach(element => {
                element.innerHTML = data.title;
            });
        });
    }

    unmute(data) {
        let groupId = data.groupId;

        let groupSidebarCard = document.querySelector(`.group-container-link[data-id="${groupId}"]`);
        groupSidebarCard.setAttribute('data-muted-until', 0);
        groupSidebarCard.classList.remove('group-muted');
    }
}