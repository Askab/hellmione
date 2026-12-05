import Modal from '/resources/js/Templates/Modal.js';
import GroupTemplates from '/resources/js/Templates/Groups/GroupTemplates.js';
import GroupEventHandler from '/resources/js/Handlers/Group/GroupEventHandler.js';
import SidebarContextMenu from '/resources/js/Handlers/ContextMenu/Sidebar/SidebarContextMenu.js';
import CommonHelper from '../../Helpers/CommonHelper';

export default class RefreshHandler {
    constructor() { }

    refreshGroupSidebarLatestMessage(message, groupUrl) {
        
        let groupListContainer = document.querySelector('.group-list-container');
        let groupContainer = document.querySelector('.group-container-link[data-id="' + message.group_id + '"]');

        let groupCardUnreadCountInt = 0;

        if(groupContainer !== null) 
        {
            let createdAt = new Date(message.created_at);
            groupContainer.setAttribute('data-updated', createdAt.getTime());

            groupContainer.querySelector('.group-card-latest-message-date').textContent = CommonHelper.compactTimeAgo(createdAt);

            /**
             * Unread message count
             */
            let groupCardUnreadCount = groupContainer.querySelector('.group-card-unread-count');

            if(groupCardUnreadCount == null && window.currentGroup.id != message.group_id) {
                groupCardUnreadCount = document.createElement('span');
                groupCardUnreadCount.classList.add('group-card-unread-count');
                groupContainer.querySelector('.group-card-name').prepend(groupCardUnreadCount);

                groupCardUnreadCountInt = parseInt(groupCardUnreadCount.textContent);
                groupCardUnreadCountInt = !isNaN(groupCardUnreadCountInt) ? groupCardUnreadCountInt : 0;

                groupCardUnreadCount.textContent = groupCardUnreadCountInt + 1;
            } else if(window.currentGroup.id != message.group_id) {
                groupCardUnreadCountInt = parseInt(groupCardUnreadCount.textContent);
                groupCardUnreadCountInt = !isNaN(groupCardUnreadCountInt) ? groupCardUnreadCountInt : 0;
                groupCardUnreadCount.textContent = groupCardUnreadCountInt + 1;
            }

            let groupCardLatestMessageContainer = groupContainer.querySelector('.group-card-latest-message-container') 
                ?? groupContainer.querySelector('.group-card-latest-message');

            if(groupCardLatestMessageContainer !== null)
            {
                groupCardLatestMessageContainer.innerHTML = (message.group.type == 2 ? ' |  ' : '') + message.clean_content.substring(0, 25) + '...';
            }

        } else {
            let groupTemplates = new GroupTemplates();

            message.group.unread_count = groupCardUnreadCountInt + 1;

            if(message.group.type == 2)
            {
                groupContainer = groupTemplates.groupSidebarGroupBlock(message.group, message , groupUrl);
            }
            else
            {
                groupContainer = groupTemplates.groupSidebarUserBlock(message.group, groupUrl, message);
            }

            GroupEventHandler.assignEventsToGroupObject(groupContainer);

            let sidebarContextMenu = document.querySelector('#context-menu-sidebar');
            let sidebarContextMenuHandler = new SidebarContextMenu(sidebarContextMenu);

            sidebarContextMenuHandler.assignEvenTo(groupContainer);

            groupListContainer.appendChild(groupContainer);
        }

        this.refreshGroupSidebarOrder();
    }

    refreshGroupSidebarOrder() {

        let listaKonténer = document.querySelector('.group-list-container');

        // 1. Kiszedjük az elemeket a tömbbe
        const chatElemekTombe = Array.from(listaKonténer.querySelectorAll('.group-container-link'));

        // 2. Rendezés a már frissített attribútumok alapján
        chatElemekTombe.sort((a, b) => {
            const aAttr = a.getAttribute('data-pinned');
            const bAttr = b.getAttribute('data-pinned');

            // Szigorú ellenőrzés: ha nincs megadva, vagy "0", vagy "false", akkor NEM pinelt (0), minden más esetben pinelt (1)
            const aPinned = (aAttr && aAttr !== '0' && aAttr !== 'false' && aAttr !== 'null') ? 1 : 0;
            const bPinned = (bAttr && bAttr !== '0' && bAttr !== 'false' && bAttr !== 'null') ? 1 : 0;

            // Első lépés: Pin állapot összehasonlítása
            if (aPinned !== bPinned) {
                return bPinned - aPinned; // A rögzített (1) kerül előre a sima (0) elé
            }

            // Második lépés: Ha mindkettő pinelt, vagy mindkettő sima, az utolsó üzenet dönt
            const aTime = parseInt(a.getAttribute('data-updated')) || 0;
            const bTime = parseInt(b.getAttribute('data-updated')) || 0;

            return bTime - aTime; // Csökkenő sorrend (a legfrissebb időbélyeg megy legfelülre)
        });

        // 3. A MÁGIA: Helyére csúsztatjuk az elemeket a DOM-ban
        chatElemekTombe.forEach(elem => listaKonténer.appendChild(elem));
    }
}