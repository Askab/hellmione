import GroupTemplates from "../../../../Templates/Groups/GroupTemplates";
import GroupEventHandler from "../../../../Handlers/Group/GroupEventHandler";

export default class WindowGroups {
    
    static build(groups) {

        //Container
        let container = document.createElement('div');
        container.classList.add('window-groups-container');

        groups.forEach(group => {

            let groupTemplates = new GroupTemplates();

            let groupBlock = groupTemplates.groupSidebarGroupBlock(group, group.latest_message);
            GroupEventHandler.assignEventsToGroupObject(groupBlock, true);
            container.appendChild(groupBlock);
        });

        return container;
    }
}