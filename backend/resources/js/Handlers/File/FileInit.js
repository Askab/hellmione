import FileUploadHandler from "./Upload/FileUploadHandler";
import FileUploadDomHandler from "./Upload/FileUploadDomHandler";

export default class FileInit {

    fileUploadContainer = null;

    constructor(fileUploadContainer) {
        this.fileUploadContainer = fileUploadContainer;
    }

    init(){

        let urls = window.hellmione.config.urls.file;
        let token = window.hellmione.config.token;

        let fileUploadHandler = new FileUploadHandler(urls, token);
        let fileUploadDomHandler = new FileUploadDomHandler(this.fileUploadContainer, fileUploadHandler);

        fileUploadDomHandler.assignDragAndDropEvens();

        //Input file button:
        document.querySelector('#message-file-input').addEventListener('change', (e) => {
            fileUploadDomHandler.handleFileUpload(e.target.files);
        });

        //message-file-img-container:
        document.querySelector('#message-file').addEventListener('click', (e) => {
            e.preventDefault();
            
            console.log('clicked');

            document.querySelector('#message-file-input').click();
        });
    }
}