import FileUploadHandler from "../../../../Handlers/File/Upload/FileUploadHandler";
import DOMHelper from "../../../../Helpers/DOMHelper";
import CommonHelper from "../../../../Helpers/CommonHelper";

export default class WindowCreateGroup {
    constructor() {
        this.title = 'New Group';
    }

    static build(group = null) {

        let csrfToken = document.querySelector('meta[name="csrf-token"]').getAttribute('content');

        let groupDataContainer = DOMHelper.makeObject('div', {
            classes: ['create-group-data-container']
        });

        /**
         * Profile picture
         */
        let formLinePicture = DOMHelper.makeObject('div', {
            classes: ['form-line']
        });

        let profilePictureHolder = DOMHelper.makeObject('div', {
            classes: ['profile-picture-holder', 'group-sidebar-profile-picture-holder', 'create-group-profile-picture-holder']
        });

        let profileAvatar = DOMHelper.makeObject('img', {
            src: CommonHelper.getImagePreviewUrl(group != null ? group.display_profile_picture.file_id : 0)
        });

        let profilePictureBorder = DOMHelper.makeObject('div', {
            classes: ['profile-picture-border'],
            style: "background-image: url('" + CommonHelper.getImagePreviewUrl(group ? group.display_profile_picture.border?.file_id ?? 0 : 0) + "')"
        });

        profilePictureHolder.appendChild(profileAvatar);
        profilePictureHolder.appendChild(profilePictureBorder);
        formLinePicture.appendChild(profilePictureHolder);

        let uploadButtonPicture = DOMHelper.makeObject('button', {
            classes: ['upload-button', 'btn-hellmione'],
            innerHTML: 'Upload Picture'
        });

        let formInputPicture = DOMHelper.makeObject('input', {
            classes: ['form-input'],
            type: 'file',
            name: 'profile_picture',
            accept: 'image/*',
            multiple: false,
            style: 'display: none'
        });

        let profilePictureHiddenInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: 'profile_picture_id',
            value: group ? group.display_profile_picture.file_id : ''
        });

        uploadButtonPicture.addEventListener('click', (e) => {
            e.preventDefault();
            formInputPicture.click();
        });

        formInputPicture.addEventListener('change', (e) => {

            let filePreviewUrl = window.hellmione.config.urls.file.preview;

            let fileUploadHandler = new FileUploadHandler(
                {
                    upload: window.hellmione.config.urls.file.upload
                },
                csrfToken
            );

            let promises = fileUploadHandler.handleFileUpload(e.target.files);

            Promise.all(promises).then(response => {

                let data = response[0].data;
                profileAvatar.src = filePreviewUrl.replace('0', data.id);

                profilePictureHiddenInput.value = data.id;

            }).catch(error => {
                console.error(error);
            });
        });

        formLinePicture.appendChild(formInputPicture);
        formLinePicture.appendChild(profilePictureHiddenInput);
        formLinePicture.appendChild(uploadButtonPicture);

        /**
         * Group Name
         */
        let formLine = DOMHelper.makeObject('div', {
            classes: ['form-line']
        });

        let formInput = DOMHelper.makeObject('input', {
            classes: ['form-input', 'hellmione-generic-form-input'],
            type: 'text',
            name: 'group_name',
            placeholder: 'Group Name',
            value: group == null ? '' : group.name
        });

        formLine.appendChild(formInput);

        /**
         * Group Title
         */
        let formLine2 = DOMHelper.makeObject('div', {
            classes: ['form-line']
        });

        let formInput2 = DOMHelper.makeObject('input', {
            classes: ['form-input', 'hellmione-generic-form-input'],
            type: 'text',
            name: 'group_title',
            placeholder: 'Group Title',
            value: group == null ? '' : group.title
        });

        formLine2.appendChild(formInput2);

        /**
         * Description
         */
        let formLine3 = DOMHelper.makeObject('div', {
            classes: ['form-line']
        });

        let formInput3 = DOMHelper.makeObject('input', {
            classes: ['form-input', 'hellmione-generic-form-input'],
            type: 'text',
            name: 'group_description',
            placeholder: 'Group Description',
            value: group == null ? '' : group.description
        });

        formLine3.appendChild(formInput3);

        groupDataContainer.appendChild(formLinePicture);
        groupDataContainer.appendChild(formLine);
        groupDataContainer.appendChild(formLine2);
        groupDataContainer.appendChild(formLine3);

        return groupDataContainer;
    }
}