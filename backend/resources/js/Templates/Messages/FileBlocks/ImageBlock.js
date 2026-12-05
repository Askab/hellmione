import { Fancybox } from "@fancyapps/ui/dist/fancybox/";

import DOMHelper from "../../../Helpers/DOMHelper";
import CommonHelper from "../../../Helpers/CommonHelper";

export default class ImageBlock {
    
    static content(file, fancyBoxObjects) {

        let filePreviewUrl = CommonHelper.getImagePreviewUrl(file.id);

        let messageFileImgContainer = DOMHelper.makeObject('div', {
            classes: ['message-file-img-container']
        });

        let messageFileImg = DOMHelper.makeObject('img', {
            classes: ['message-file-img'],
            src: filePreviewUrl
        });

        fancyBoxObjects.push({
            src: filePreviewUrl,
            caption: file.name
        });

        messageFileImg.addEventListener('click', () => {

            Fancybox.show(fancyBoxObjects);
        });

        messageFileImgContainer.appendChild(messageFileImg);

        return messageFileImgContainer;
    }
}