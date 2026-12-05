import ReactionHandler from "../../Handlers/Message/ReactionHandler";

export default class ReactionTemplates {

    static reactionBlock(reaction) {

    }

    static reactionInfoWindow(reactionData) {

        let reactionInfoModal = document.createElement('div');
        reactionInfoModal.classList.add('reaction-info-modal');

        //Blurred background
        let windowBackground = document.createElement('div');
        windowBackground.classList.add('blurred-window-background');
        windowBackground.addEventListener('click', () => {
            reactionInfoModal.remove();
            windowBackground.remove();
        });

        document.body.append(windowBackground);

        let header = document.createElement('div');
        header.classList.add('reaction-info-modal-header');
        header.textContent = 'Reactions';

        //Close button
        let closeButton = document.createElement('button');
        closeButton.classList.add('reaction-info-modal-close-button');
        closeButton.innerHTML = '&times;';
        closeButton.addEventListener('click', () => {
            reactionInfoModal.remove();
            windowBackground.remove();
        });
        header.appendChild(closeButton);

        let emojiGroups = document.createElement('div');
        emojiGroups.classList.add('reaction-tabs');

        let tabContainer = document.createElement('div');
        tabContainer.classList.add('tab-container');

        let tab = document.createElement('div');
        tab.classList.add('tab');

        let tabButtons = [];

        //"All" tab
        let tabButton = document.createElement('div');
        tabButton.classList.add('tab-button');
        tabButton.setAttribute('data-emoji', 'all');

        let emoji = document.createElement('span');
        emoji.classList.add('emoji');
        emoji.textContent = 'All';

        tabButton.appendChild(emoji);
        emojiGroups.appendChild(tabButton);
        tabButtons.push(tabButton);

        reactionData.forEach(reaction => {
            let tabButton = document.createElement('div');
            tabButton.classList.add('tab-button');
            tabButton.setAttribute('data-emoji', reaction.emoji);

            let emoji = document.createElement('span');
            emoji.classList.add('emoji');
            emoji.textContent = reaction.emoji + ' ' + reaction.count;

            tabButton.appendChild(emoji);

            emojiGroups.appendChild(tabButton);

            tabButtons.push(tabButton);
        });

        tab.appendChild(this.renderReactionInfoTab(reactionData, 'all'));

        tabContainer.appendChild(tab);

        reactionInfoModal.appendChild(header);
        reactionInfoModal.appendChild(emojiGroups);
        reactionInfoModal.appendChild(tabContainer);

        // tab váltás
        tabButtons.forEach(tabButton => {
            tabButton.addEventListener('click', () => {

                tabButtons.forEach(t => t.classList.remove('active'));
                tabButton.classList.add('active');
                tab.innerHTML = '';
                tab.appendChild(this.renderReactionInfoTab(reactionData, tabButton.getAttribute('data-emoji')));
            });
        });

        return reactionInfoModal;
    }

    static renderReactionInfoTab(reactionData, emoji = 'all') {

        console.log(reactionData, emoji);

        let content = document.createElement('div');
        content.classList.add('reaction-content');

        let usersToShow = [];

        if (emoji == 'all') {
            reactionData.forEach(r => {
            r.users.forEach(u => usersToShow.push(`${r.emoji} ${u} `));
            });
        } else {
            const r = reactionData.find(r => r.emoji === emoji);
            if (r) usersToShow = r.users.map(u => `${r.emoji} ${u}`);
        }

        console.log(usersToShow);

        usersToShow.forEach(u => {
            const div = document.createElement('div');
            div.className = 'user';
            div.textContent = u;
            content.appendChild(div);
        });

        return content;
    }

    static reactionEvent(reactionData, eventType = 'added') {
        
        let messageContainer = document.querySelector(`.message-container[data-id="${reactionData.message_id}"]`);
        let messageReactionsContainer = messageContainer.querySelector('.message-reactions-container');
        let messageReaction = null;

        if(eventType == 'added') {

            if(messageReactionsContainer == null || messageReactionsContainer == undefined) {

                messageReactionsContainer = document.createElement('div');
                messageReactionsContainer.classList.add('message-reactions-container');
                messageContainer.querySelector('.message-data-container').appendChild(messageReactionsContainer);
            }

            messageReaction = document.querySelector(`.message-reaction[data-message-id="${reactionData.message_id}"][data-emoji="${reactionData.emoji}"]`);

            if(messageReaction == null) {

                messageReaction = document.createElement('div');
                messageReaction.classList.add('message-reaction');

                if(reactionData.user_id == window.currentUser.id){
                     messageReaction.classList.add('reacted');
                }

                messageReaction.setAttribute('data-message-id', reactionData.message_id);
                messageReaction.setAttribute('data-emoji', reactionData.emoji);

                let emoji = document.createElement('span');
                emoji.classList.add('message-reaction-emoji');
                emoji.textContent = reactionData.emoji;

                let count = document.createElement('span');
                count.classList.add('message-reaction-count');
                count.textContent = 1;

                messageReaction.appendChild(emoji);
                messageReaction.appendChild(count);

                let rh = new ReactionHandler();
                rh.assignReactionInfoEvents(messageReaction);

                messageReactionsContainer.appendChild(messageReaction);
            } else {

                if(reactionData.user_id == window.currentUser.id){
                     messageReaction.classList.add('reacted');
                }

                let reactionCount = messageReaction.querySelector('.message-reaction-count').textContent;

                reactionCount = parseInt(reactionCount) + 1;

                messageReaction.querySelector('.message-reaction-count').textContent = reactionCount;
            }
        } else if(eventType == 'removed') {

            messageReaction = document.querySelector(`.message-reaction[data-message-id="${reactionData.message_id}"][data-emoji="${reactionData.emoji}"]`);

            if(messageReaction == null) return;

            let messageReactionCount = messageReaction.querySelector('.message-reaction-count').textContent;

            if(parseInt(messageReactionCount) == 1) {
                messageReaction.remove();
                return;
            }

            if(reactionData.user_id == window.currentUser.id){
                messageReaction.classList.remove('reacted');
            }

            messageReactionCount = parseInt(messageReactionCount) - 1;
            messageReaction.querySelector('.message-reaction-count').textContent = messageReactionCount;
        }

        return messageReaction;
    }
}