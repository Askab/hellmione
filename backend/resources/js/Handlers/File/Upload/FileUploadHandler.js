import axios from "axios";

export default class FileUploadHandler {

    urls = {};
    token = null;

    constructor(urls, token){
        this.urls = urls;
        this.token = token;
    }

    handleFileUpload(files){

        if(!files.length){
            return;
        }

        let results = [];

        ([...files]).forEach((file, index) => {

            let formData = new FormData();

            formData.append('file', file);
            formData.append('_token', this.token);

            let axiosPromise = axios.post(this.urls.upload, formData, {

                onUploadProgress: ( progressEvent ) => {
                    let progressBar = document.querySelector('.file-preview-skeleton[data-index="' + index + '"] .file-preview-upload-progress');

                    if(progressBar == null){
                        return;
                    }
                    
                    let progress = parseInt( Math.round( ( progressEvent.loaded / progressEvent.total ) * 100 ) );

                    progressBar.innerHTML = progress + '%';
                    progressBar.style.width = progress + '%';
                }
            })
            .then(response => {

                return response.data;
            }).catch(error => {
                console.log(error);
            });

            results.push(axiosPromise);
        });

        return results;
    }
}