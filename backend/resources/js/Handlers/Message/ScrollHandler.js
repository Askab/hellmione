import CommonHelper from "../../Helpers/CommonHelper";
import DOMHelper from '../../Helpers/DOMHelper';
import MessageBlock from '/resources/js/Templates/Messages/MessageBlock.js';
import ReactionTemplates from '/resources/js/Templates/Reactions/ReactionTemplates.js';
import axios from "axios";

export default class ScrollHandler {

    config = {};
    messageBlock = null;

    constructor(config) {
        this.config = config;
        this.messageBlock = new MessageBlock(config);
    }

    initScroll() {
        DOMHelper.scrollToBottom('.message-list-container');

        let loading = false;

        this.config.container.addEventListener('scroll', async () => {

            let searchInput = document.querySelector('#current-group-message-search');

            if (this.config.container.scrollTop === 0 && !loading && searchInput.value == '') {
                loading = true;
                const timestamp = this.config.container.firstElementChild?.getAttribute('data-timestamp') ?? Math.round(+new Date()/1000); 
                
                this.loadMessages(timestamp);

                loading = false;
            }
        });
    }

    loadMessages(timestamp, scrollToBottom = false) {

        if(window.currentGroup == null || window.currentGroup == undefined){
            return;
        }
        
        axios
            .post(window.hellmione.config.urls.message.scroll, {
                last_message_id: timestamp,
                group_id: window.currentGroup.id
            })
            .then(response => {

                let oldScrollHeight = this.config.container.scrollHeight;

                response.data.data.forEach((message, i) => {

                    if(this.config.container.querySelector(`[data-id="${message.id}"]`) == null){

                        this.config.container.prepend(this.messageBlock.content(
                            message, 
                            this.config.currentUser,
                            false,
                            (response.data.data[i + 1]?.author.id || 0)
                        ));

                        //Reactions
                        if(message.reactions != null)
                        {
                            message.reactions.forEach(rc => {
                                ReactionTemplates.reactionEvent(rc);
                            });
                        }
                    } /*else {
                        console.log('Message ( ' + message.id + ' ) block already exists!');
                    }*/

                    if(scrollToBottom){
                        DOMHelper.scrollToBottom('.message-list-container');
                    }
                });

                let newScrollHeight = this.config.container.scrollHeight;

                this.config.container.scrollTop += (newScrollHeight - oldScrollHeight) - 100;
            })
            .catch(error => {

                console.log(error);
            });
    }
    
    static initScrollToSpecificMessage(messageReplyContainer){

        messageReplyContainer.addEventListener('click', async () => {

            let parentMessageId = messageReplyContainer.getAttribute('data-parent-id');

            if(this.checkLoadedMessages(parentMessageId)){
                return;
            }

            // If its not loaded, scroll to the top
            let attempts = 0;
            const maxAttempts = 12;

            while (!this.checkLoadedMessages(parentMessageId) && attempts < maxAttempts) {

                document.querySelector('.message-list-container').scrollTo({ top: 0, behavior: 'smooth' });

                await CommonHelper.sleep(910);
                attempts++;
            }
        });
    }

    static async scrollToMessageByData(pinnedMessage) {

        let messageId = pinnedMessage.message?.id ?? pinnedMessage.id ?? pinnedMessage;

        console.log('scrollToMessageByData:', messageId);

        if(ScrollHandler.checkLoadedMessages(messageId)){
            return;
        }

        // If its not loaded, scroll to the top
        let attempts = 0;
        const maxAttempts = 12;

        while (!ScrollHandler.checkLoadedMessages(messageId) && attempts < maxAttempts) {

            document.querySelector('.message-list-container').scrollTo({ top: 0, behavior: 'smooth' });

            await CommonHelper.sleep(910);
            attempts++;
        }
    }

    static checkLoadedMessages(parentMessageId){

        let ParentMessageLoadedObject = document.querySelector('.message-list-container .message-container[data-id="' + parentMessageId + '"]');

        // If its already loaded
        if(ParentMessageLoadedObject != null) {
            ParentMessageLoadedObject.scrollIntoView();

            ParentMessageLoadedObject.classList.add('message-highlight');

            setTimeout(() => ParentMessageLoadedObject.classList.remove('message-highlight'), 2000);

            return true;
        }

        return false;
    }
}