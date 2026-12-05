import DOMHelper from "../../Helpers/DOMHelper";

export default class LinkPreviewBlock {

    static content(metadata) {

        if(metadata == null) {
            return;
        }

        if(metadata.type == 'image') {

            let imageUrl = metadata.url.replaceAll('"', '').replaceAll("'", '');

            let imageWrapper = DOMHelper.makeObject('div', {
                classes: ['message-data-image-wrapper']
            });

            imageWrapper.addEventListener('click', () => {
                window.open(imageUrl, '_blank');
            });

            let image = DOMHelper.makeObject('img', {
                src: imageUrl
            });

            imageWrapper.appendChild(image);

            return imageWrapper;
        }

        let videoProviders = ['youtube', 'vimeo', 'tiktok', 'facebook', 'twitch', 'dailymotion'];

        const borderColor = metadata.color;
        const isVideo = videoProviders.includes(metadata.provider?.toLowerCase() ?? '') && metadata.embed_html;

        let linkPreviewCard = DOMHelper.makeObject('div', {
            classes: ['link-preview-card' ],
            style: "border-left-color: " + borderColor
        });

        let providerHeader = DOMHelper.makeObject('div', {
            classes: ['provider-header']
        });

        if(metadata.favicon) {

            let providerFavicon = DOMHelper.makeObject('img', {
                classes: ['provider-favicon'],
                src: metadata.favicon
                
            });

            providerHeader.appendChild(providerFavicon);
        }

        let providerName = DOMHelper.makeObject('div', {
            classes: ['provider-name'],
            innerHTML: metadata.provider || ''
        });

        providerHeader.appendChild(providerName);

        let previewTitle = DOMHelper.makeObject('div', {
            classes: ['preview-title'],
            innerHTML: `<a href="${metadata.url}" target="_blank">${metadata.title}</a>`
        });

        let mediaContainer = DOMHelper.makeObject('div', {
            classes: ['media-container']
        });

        if(isVideo) {

            let videoWrapper = DOMHelper.makeObject('div', 
                {
                    classes: ['video-wrapper']
                },
                //Events
                {
                    click: () => {
                        videoWrapper.innerHTML =  metadata.embed_html;
                    }
                }
            );

            let previewImg = DOMHelper.makeObject('img', {
                classes: ['preview-img'],
                src: metadata.image 
            });

            let playButtonOverlay = DOMHelper.makeObject('div', {
                classes: ['play-button-overlay'],
                innerHTML: '▶'
            });

            videoWrapper.appendChild(previewImg);
            videoWrapper.appendChild(playButtonOverlay);

            mediaContainer.appendChild(videoWrapper);
        } else {
            
            if(metadata.image != null){
                let previewImg = DOMHelper.makeObject('img', {
                    classes: ['preview-img'],
                    src: metadata.image
                });

                mediaContainer.appendChild(previewImg);
            }
        }

        let previewDescription = DOMHelper.makeObject('div', {
            classes: ['preview-description'],
            innerHTML: metadata.description || ''
        });

        linkPreviewCard.appendChild(providerHeader);
        linkPreviewCard.appendChild(previewTitle);
        linkPreviewCard.appendChild(mediaContainer);
        linkPreviewCard.appendChild(previewDescription);

        return linkPreviewCard;
    }
}