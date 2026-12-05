import GroupTemplates from '../../Templates/Groups/GroupTemplates';
import GroupEventHandler from '../Group/GroupEventHandler';

export default class GroupSidebarHandler {
    constructor() {
        this.groupListContainer = document.querySelector('.group-list-container');
    }

    init(groups) {

        let unreadGlobalCount = 0;

        groups.forEach(group => {

            let groupObjectContent = null;
            let groupTemplates = new GroupTemplates();
            let groupUrl = `/groups/${group.id}`;

            if(group.type == 2) //If it's a GROUP chat
            {
                groupObjectContent = groupTemplates.groupSidebarGroupBlock(group, group.latest_message , groupUrl);
            }
            else
            {
                groupObjectContent = groupTemplates.groupSidebarUserBlock(group, groupUrl, group.latest_message);
            }

            groupObjectContent.setAttribute('data-id', group.id);

            /**
             * =========== Click Event  ===========
             */
            GroupEventHandler.assignEventsToGroupObject(groupObjectContent);

            this.groupListContainer.append(groupObjectContent);

            /*
            * Handle the unread count
            */
            unreadGlobalCount = unreadGlobalCount + group.unread_count;
        });

        window.currentUser.unreadMessagesGlobalCount = unreadGlobalCount;
    }
}