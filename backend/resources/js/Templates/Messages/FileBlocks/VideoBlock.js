import DOMHelper from "../../../Helpers/DOMHelper";
import CommonHelper from "../../../Helpers/CommonHelper";

export default class VideoBlock {
    
    static content(file) {

        let messageFileVideoContainer = DOMHelper.makeObject('div', {
            classes: ['message-file-video-container']
        });

        let messageFileVideo = DOMHelper.makeObject('video', {
            classes: ['message-file-video'],
            id: 'video-' + file.id
        });

        messageFileVideo.setAttribute('data-id', file.id);

        // Source
        let source = document.createElement('source');
        source.setAttribute('src', CommonHelper.getImagePreviewUrl(file.id));
        source.setAttribute('type', 'video/' + file.ext);
        messageFileVideo.appendChild(source);

        //Play button overlay
        let playButtonOverlay = DOMHelper.makeObject('div', {
            classes: ['play-button-overlay'],
            style: 'z-index: 3'
        });
        
        //Play button
        let playButton = DOMHelper.makeObject('i', {
            classes: ['fas', 'fa-play']
        });

        playButton.addEventListener('click', () => {

            if(messageFileVideo.paused || messageFileVideo.ended) {
                messageFileVideo.play();
                playButtonOverlay.style.display = 'none';
                messageFileVideo.setAttribute('controls', '');
            } else {
                messageFileVideo.pause();
            }            
        });

        let pauseEvent = () => {
            console.log('ended OR paused');
            messageFileVideo.removeAttribute('controls');
            playButtonOverlay.style.display = 'flex';
        };

        messageFileVideo.addEventListener('pause', pauseEvent);
        messageFileVideo.addEventListener('ended', pauseEvent);

        playButtonOverlay.appendChild(playButton);

        messageFileVideoContainer.appendChild(playButtonOverlay);

        messageFileVideoContainer.appendChild(messageFileVideo);

        return messageFileVideoContainer;
    }
}