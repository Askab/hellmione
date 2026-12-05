import axios from 'axios';
import { Fancybox } from "@fancyapps/ui/dist/fancybox/";

import DOMHelper from "../../Helpers/DOMHelper";

/**
 * Sub templates
 */
import ImageBlock from "./FileBlocks/ImageBlock";
import VideoBlock from "./FileBlocks/VideoBlock";
import AudioBlock from "./FileBlocks/AudioBlock";
import Window from '/resources/js/UI/Window/Common/Window.js';
/*import DocumentBlock from "./FileBlocks/DocumentBlock";*/

export default class FileBlock {

    static content(message) {

        let files = message.files;

        let fileUrls = window.hellmione.config.urls.file;

        let messageFilesContainer = DOMHelper.makeObject('div', {
            classes: ['message-files-container']
        });

        let fancyBoxObjects = [];

        for(let i = 0; i < files.length; i++)
        {
            let messageFile = DOMHelper.makeObject('div', {
                classes: ['message-file'],
                data: {
                    'id': files[i].id,
                    'message-id': message.id
                }
            });

            if(message.author.id == window.currentUser.id){

                let deleteAttachmentIcon = DOMHelper.makeObject('i', {
                    classes: ['far', 'fa-trash-alt', 'message-file-delete-icon'],
                    style: "cursor: pointer; color: red;"
                });
                
                //Click event
                deleteAttachmentIcon.addEventListener('click', () => {

                    if(document.querySelector('.pinned-messages-modal') != null) {
                        return;
                    }

                    if(confirm('Are you sure you want to delete this attachment?') == false) {
                        return;
                    }

                    axios
                        .post(window.hellmione.config.urls.message.deleteAttachment,
                            {
                                id: message.id,
                                file_id: files[i].id
                            }
                        )
                        .then(response => {
                            messageFile.remove();
                        });
                });

                messageFile.appendChild(deleteAttachmentIcon);
            }

            /*
            * Image
            */
            let imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'ico', 'jfif', 'svg'];
            let videoExtensions = ['mp4', 'webm', 'ogg'];
            let audioExtensions = ['mp3', 'wav', 'ogg'];

            let isImage = imageExtensions.includes(files[i].name.split('.').pop().toLowerCase());
            let isVideo = videoExtensions.includes(files[i].name.split('.').pop().toLowerCase());
            let isAudio = audioExtensions.includes(files[i].name.split('.').pop().toLowerCase());


            if(isImage){

                let messageFileImgContainer = ImageBlock.content(files[i], fancyBoxObjects);

                messageFile.appendChild(messageFileImgContainer);

            } else if(isVideo) {

                let messageFileVideoContainer = VideoBlock.content(files[i]);

                messageFile.appendChild(messageFileVideoContainer);
            } else if(isAudio) {

                let messageFileAudioContainer = AudioBlock.content(files[i]);

                messageFile.appendChild(messageFileAudioContainer);
            }
             else {

                // Header 
                    let messageFileHeader = DOMHelper.makeObject('div', {
                    classes: ['message-file-header']
                });
                

                let messageFileName = DOMHelper.makeObject('span', {
                    classes: ['message-file-name'],
                    innerHTML: files[i].name.substr(0, 20) + '...'
                });

                messageFileHeader.appendChild(messageFileName);

                messageFile.appendChild(messageFileHeader);

                // File

                let messageFileImgContainer = DOMHelper.makeObject('div', {
                    classes: ['message-file-img-container']
                });

                let messageFileImg = DOMHelper.makeObject('i', {
                    classes: ['far', 'fa-file']
                });

                messageFileImg.addEventListener('click', () => {

                    //Download file
                    axios.post(fileUrls.download, {
                        id: files[i].id
                    },
                    {
                        responseType: 'blob' 
                    })
                    .then((response) => {

                        let blob = new Blob([response.data], { type: 'application/octet-stream' });
                        let link = document.createElement('a');
                        link.href = window.URL.createObjectURL(blob);
                        link.download = files[i].name;
                        link.click();
                    })
                    .catch((error) => {
                        let errorH2 = document.createElement('h2');
                        
                        let errorMessage = error.response.data.message;
                        if(errorMessage == null){
                            errorMessage = error.response.status == 404 ? 'File not found' : 'Something went wrong';
                        }

                        errorH2.textContent = errorMessage;

                        let windowModal = new Window({
                            title: 'Error',
                            content: errorH2,
                            footer: '',
                            id: 'message-send-error-modal',
                            class: 'message-send-error-modal',
                            type: 'error'
                        });

                        windowModal.open();
                    });
                });

                messageFileImgContainer.appendChild(messageFileImg);
                messageFile.appendChild(messageFileImgContainer);
            }

            messageFilesContainer.appendChild(messageFile);
        }

        Fancybox.bind('[data-fancybox="gallery"]', {
        // Your custom options for a specific gallery
        });

        return messageFilesContainer;
    }
}