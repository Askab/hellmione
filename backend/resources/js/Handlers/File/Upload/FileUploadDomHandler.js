import axios from "axios";

export default class FileUploadDomHandler {

    fileUploadContainer = null;
    fileUploadHandler = null;

    imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'ico', 'jfif', 'svg'];

    constructor(fileUploadContainer, fileUploadHandler) {

        this.fileUploadContainer = fileUploadContainer;
        this.fileUploadHandler = fileUploadHandler;
    }

    assignDragAndDropEvens() {

        this.fileUploadContainer.addEventListener('dragenter', (e) => {
            e.preventDefault();

            if (document.querySelector('.file-upload-overlay')) {
                return;
            }

            let fileUploadOverlay = document.createElement('div');
            fileUploadOverlay.classList.add('file-upload-overlay');
            fileUploadOverlay.innerHTML = "Drop files here";

            this.fileUploadContainer.appendChild(fileUploadOverlay);
        });

        this.fileUploadContainer.addEventListener('dragover', (e) => {

            e.preventDefault();
        });

        this.fileUploadContainer.addEventListener('drop', (e) => {

            e.preventDefault();

            console.log(e.dataTransfer.files);

            let fileUploadOverlay = document.querySelector('.file-upload-overlay');

            if (fileUploadOverlay) {
                fileUploadOverlay.remove();
            }

            this.handleFileUpload(e.dataTransfer.files);
        });

        this.fileUploadContainer.addEventListener('paste', (e) => {
            e.preventDefault();

            const data = e.clipboardData;
            const file = data && data.files && data.files[0];
            if (file) {
                this.handleFileUpload(data.files);
            }
        });
    }

    handleFileUpload(files) {

        let fileArray = Array.from(files);

        fileArray.forEach((file, index) => {

            this.insertUploadedFileSkeletonBlockToInput(file,index);
        });

        let axiosPromises = this.fileUploadHandler.handleFileUpload(files);

        axiosPromises.forEach((promise, index) => {

            promise.then(response => {

                console.log('file promise', response);
                document.querySelector('.file-preview-skeleton[data-index="' + index + '"]').remove();
                this.insertUploadedFileBlockToInput(response.data);
            })
            .catch(error => {});
        });
    }

    insertUploadedFileSkeletonBlockToInput(file, index) {

        let inputContainer = document.querySelector('.home-right-container .message-input-container');

        console.log("inputContainer", inputContainer);

        if(inputContainer == null) {
            console.log('no input container');
            return;
        }

        let form = inputContainer.querySelector('form');

        if(form == null) {
            console.log('no form');
            return;
        }

        let filePreviewContainer = document.querySelector('.file-preview-container');

        if(filePreviewContainer == null) {

            filePreviewContainer = document.createElement('div');
            filePreviewContainer.classList.add('file-preview-container');

            inputContainer.prepend(filePreviewContainer);
        }

        /**
         * File
         */
        let filePreview = document.createElement('div');
        filePreview.classList.add('file-preview');
        filePreview.classList.add('file-preview-skeleton');
        filePreview.setAttribute('data-index', index);

        /**
         * Header
         */
        let filePreviewHeader = document.createElement('div');
        filePreviewHeader.classList.add('file-preview-header');

        let fileNameSpan = document.createElement('span');
        fileNameSpan.textContent = file.name.length > 20 ? file.name.substring(0, 15) + '...' : file.name;
        fileNameSpan.title = file.name;

        filePreviewHeader.append(fileNameSpan);

        filePreview.appendChild(filePreviewHeader);

        /**
         * Upload progress
         */
        let filePreviewUploadProgress = document.createElement('div');
        filePreviewUploadProgress.classList.add('file-preview-upload-progress');

        let filePreviewUploadProgressInner = document.createElement('div');
        filePreviewUploadProgressInner.classList.add('file-preview-upload-progress-inner');

        filePreviewUploadProgress.appendChild(filePreviewUploadProgressInner);

        filePreview.appendChild(filePreviewUploadProgress);

        filePreviewContainer.appendChild(filePreview);
    }

    insertUploadedFileBlockToInput(file) {

        let inputContainer = document.querySelector('.home-right-container .message-input-container');

        console.log("inputContainer", inputContainer);

        if(inputContainer == null) {
            console.log('no input container');
            return;
        }

        let form = inputContainer.querySelector('form');

        if(form == null) {
            console.log('no form');
            return;
        }

        let filePreviewContainer = document.querySelector('.file-preview-container');

        if(filePreviewContainer == null) {

            filePreviewContainer = document.createElement('div');
            filePreviewContainer.classList.add('file-preview-container');

            inputContainer.prepend(filePreviewContainer);
        }

        /**
         * File
         */
        let filePreview = document.createElement('div');
        filePreview.classList.add('file-preview');

        /**
         * Header
         */
        let filePreviewHeader = document.createElement('div');
        filePreviewHeader.classList.add('file-preview-header');

        let fileNameSpan = document.createElement('span');
        fileNameSpan.textContent = file.filename.length > 20 ? file.filename.substring(0, 15) + '...' : file.filename;
        fileNameSpan.title = file.filename;

        filePreviewHeader.append(fileNameSpan);

        let filePreviewCloseButton = document.createElement('button');
        filePreviewCloseButton.classList.add('file-preview-close-button');
        filePreviewCloseButton.innerHTML = '&times;';
        filePreviewCloseButton.addEventListener('click', () => {

            filePreview.remove();
            hiddenFileIdInput.remove();

                axios.post(this.fileUploadHandler.urls.delete, {
                    id: file.id
                })
                .then(response => {
                    console.log(response);
                }).catch(error => {
                    console.log(error);
                });
        });

        filePreviewHeader.append(filePreviewCloseButton);

        filePreview.append(filePreviewHeader);
        /*
         * Image
         */
        let isImage = this.imageExtensions.includes(file.filename.split('.').pop().toLowerCase());
        
        let filePreviewImageContainer = document.createElement('div');
        filePreviewImageContainer.classList.add('file-preview-image-container');

        let filePreviewImage = null;

        if(isImage) {
            filePreviewImage = document.createElement('img');
            filePreviewImage.classList.add('file-preview-image');
            filePreviewImage.setAttribute('src', this.fileUploadHandler.urls.preview.replace('0', file.id));
            filePreviewImageContainer.append(filePreviewImage);
        } else {

            filePreviewImage = document.createElement('i');
            filePreviewImage.classList.add('fa');
            filePreviewImage.classList.add('fa-file');
            filePreviewImageContainer.append(filePreviewImage);
        }

        filePreview.append(filePreviewImageContainer);

        filePreviewContainer.append(filePreview);

        let hiddenFileIdInput = document.createElement('input');
        hiddenFileIdInput.setAttribute('type', 'hidden');
        hiddenFileIdInput.setAttribute('name', 'files[]');
        hiddenFileIdInput.setAttribute('value', file.id);

        form.append(hiddenFileIdInput);
    }
}