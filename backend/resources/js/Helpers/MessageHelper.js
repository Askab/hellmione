export default class MessageHelper {
    
    static findClosestDataHeader(messageContainer){
        
        let currentContainer = messageContainer;
        let messageDataHeader = currentContainer.querySelector('.message-data-header');

        let attempt = 0;
        while(messageDataHeader == null && attempt <= 50) {

            currentContainer = currentContainer.previousElementSibling;
            messageDataHeader = currentContainer.querySelector('.message-data-header');
            attempt++;
        }

        return messageDataHeader;
    }
}