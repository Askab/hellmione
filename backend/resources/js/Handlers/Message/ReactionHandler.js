import data from '@emoji-mart/data';
import { init, SearchIndex, Picker } from 'emoji-mart';
import CommonHelper from "../../Helpers/CommonHelper";
import ReactionTemplates from '/resources/js/Templates/Reactions/ReactionTemplates.js';

export default class ReactionHandler {

    picker = null;

    emojiSelectEvent = (emoji) => {

                const activeMessageId = document.querySelector('#context-menu').getAttribute('active-message-id');

                //React to the message
                axios.post(this.urls.react, {
                    group_id: window.currentGroup.id,
                    message_id: activeMessageId,
                    emoji: emoji.native
                }).then(response => {

                    console.log('Reaction response', response.data);

                }).catch(error => {
                    console.log(error);
                });

                //Close the emoji picker
                this.picker.remove();

                //Save to the frequently used emojis
                const frequentlyUsedEmojis = JSON.parse(localStorage.getItem('emoji-mart.frequently')) || {};
                frequentlyUsedEmojis[emoji.id] = (frequentlyUsedEmojis[emoji.id] || 0) + 1;
                localStorage.setItem('emoji-mart.frequently', JSON.stringify(frequentlyUsedEmojis));

                //Update the frequently used emojis
                this.initFrequentlyUsedEmojis();
            };

    urls = {}

    constructor() {
        this.urls = window.hellmione.config.urls.message;
    }

    initReactions() {

        init({ data });

        this.initFrequentlyUsedEmojis();

        this.picker = new Picker({
            //parent: document.body,
            recent: [],          // ← kikapcsolja a built-in recentet
            data,
            theme: 'dark',
            previewPosition: 'none',
            searchPosition: 'top',
            navPosition: 'bottom',
            onEmojiSelect: this.emojiSelectEvent
        });

        document.querySelector('button[data-action="reaction"]').addEventListener('click', () => {

            const coords = CommonHelper.getCaretPosition();
            if (!coords) return

            this.picker.style.position = 'absolute'
            this.picker.style.left = coords.left + 'px'
            this.picker.style.top = coords.top + 'px'

            document.body.appendChild(this.picker);
        });

        document.addEventListener('keydown', (e) => {
            
            if (e.key === 'Escape' && this.picker !== null) {
                this.picker.remove();
            }
        });
    }

    initFrequentlyUsedEmojis() {

        //Get frequently used emojis from the local storage
        const frequentlyUsedEmojis = JSON.parse(localStorage.getItem('emoji-mart.frequently'));
        const skin = localStorage.getItem('emoji-mart.skin') ?? 0;

        const contextMenuFrequentlyUsedEmojis = document.querySelector('#context-menu .context-menu-frequent-emojis');

        if(frequentlyUsedEmojis) {

            const sortedEmojis = Object.entries(frequentlyUsedEmojis)
                .sort((a, b) => b[1] - a[1]) // count szerint csökkenő
                .map(([id]) => id);
            
            let maximumEmojis = 5;
            let index = 1;
            contextMenuFrequentlyUsedEmojis.innerHTML = '';

            for(let i = 0; i < sortedEmojis.length; i++) {
                const emoji = sortedEmojis[i];

                if(index > maximumEmojis) {
                    break;
                }

                getEmoji(emoji, skin).then((emojiObject) => {

                    let emojiButton = document.createElement('button');
                    emojiButton.setAttribute('data-action', 'emoji');
                    emojiButton.innerHTML = emojiObject.native;

                    emojiButton.addEventListener('click', () => {
                        this.emojiSelectEvent( emojiObject );
                    });

                    contextMenuFrequentlyUsedEmojis.appendChild(emojiButton);
                });

                index++;
            }
        }

        //Search for emoji
        async function getEmoji(name, skin = 0) {
            
            const emojis = await SearchIndex.search(name)

            if(emojis.length === 0) {
                return null;
            }

            return {
                id: emojis[0].id,
                native: emojis[0]?.skins[skin]?.native ?? emojis[0]?.skins[0].native
            };
        }
    }

    assignReactionInfoEvents(messageReaction) {

        let click = (e) => {

            e.stopPropagation();

            console.log('clicked',this.config);

            let messageId = messageReaction.getAttribute('data-message-id');
            let emoji = messageReaction.getAttribute('data-emoji');

            axios.post(this.urls.react, {
                message_id: messageId,
                group_id: window.currentGroup.id,
                emoji: emoji
            })
            .then(response => {
                //ReactionTemplates.reactionEvent(response.data, response.data.status);

                console.log(response.data);

            }).catch(error => {
                console.log(error);
            });
        };

        //Click
        messageReaction.addEventListener('click', (e) => {
            click(e);
        });
     }
}