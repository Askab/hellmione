import DOMHelper from "../../Helpers/DOMHelper";

export default class PinnedByBlock {
    
    static content(pinnedMessage) {

        let pinnedByContainer = DOMHelper.makeObject('div', {
            classes: ['pinned-by-container']
        });

        //Pinned icon
        let pinnedByIcon = DOMHelper.makeObject('i', {
            classes: ['fas', 'fa-thumbtack']
        });

        let pinnedByHeader = DOMHelper.makeObject('div', {
            classes: ['pinned-by-header'],
            innerHTML: 'Pinned by '
        });

        let pinnedByUsername = DOMHelper.makeObject('span', {
            classes: ['pinned-by-username'],
            data: {
                'user-id': pinnedMessage.pinned_by.id
            },
            innerHTML: pinnedMessage.pinned_by.html_name ?? pinnedMessage.pinned_by.name
        });

        //Pin timestamp
        let createdAt = new Date(pinnedMessage.created_at);

        let pinnedByTimestamp = DOMHelper.makeObject('span', {
            classes: ['pinned-by-timestamp'],
            innerHTML: ' (' + createdAt.toLocaleString() + ')'
        })

        pinnedByContainer.appendChild(pinnedByIcon);
        pinnedByHeader.appendChild(pinnedByUsername);
        pinnedByContainer.appendChild(pinnedByHeader);
        pinnedByContainer.appendChild(pinnedByTimestamp);

        return pinnedByContainer;
    }
}