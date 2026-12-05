import DOMHelper from "../../../Helpers/DOMHelper";
import CommonHelper from "../../../Helpers/CommonHelper";

export default class AudioBlock {
    constructor(file, message) {
        this.file = file;
        this.message = message;
    }

    static content(file) {
        
        let messageFileAudioContainer = DOMHelper.makeObject('div', {
            classes: ['message-file-audio-container']
        });

        let messageFileAudio = DOMHelper.makeObject('audio', {
            classes: ['message-file-audio'],
            id: 'audio-' + file.id,
            controls: true
        });

        messageFileAudio.setAttribute('data-id', file.id);

        // Source
        let source = document.createElement('source');
        source.setAttribute('src', CommonHelper.getImagePreviewUrl(file.id));
        source.setAttribute('type', 'audio/' + file.ext);
        messageFileAudio.appendChild(source);

        messageFileAudioContainer.appendChild(messageFileAudio);

        return messageFileAudioContainer;
    }
}