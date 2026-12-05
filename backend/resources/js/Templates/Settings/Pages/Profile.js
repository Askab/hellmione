import FileUploadHandler from "../../../Handlers/File/Upload/FileUploadHandler";
import CommonHelper from "../../../Helpers/CommonHelper";
import DOMHelper from "../../../Helpers/DOMHelper";

import editorNanoConfig from "../../../Config/ckeditor5-nano-config.js";
import { ClassicEditor } from 'ckeditor5';
import axios from "axios";

export default class Profile {

    static content(data) {

        let csrfToken = document.querySelector('meta[name="csrf-token"]').getAttribute('content');

        let profileSettingsContainer = DOMHelper.makeObject('div', {
            classes: ['profile-settings-container']
        });

        let profileForm = DOMHelper.makeObject('form', {
            name: 'profile-form',
            action: window.hellmione.config.urls.user.update,
            method: 'POST',
            enctype: 'multipart/form-data'
        });

        let csrfInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: '_token',
            value: csrfToken,
            autocomplete: 'off'
        });

        profileForm.appendChild(csrfInput);

        let profileHeaderSettings = DOMHelper.makeObject('div', {
            classes: ['profile-header-settings']
        });

        let profileBannerSettings = DOMHelper.makeObject('div', {
            classes: ['profile-banner-settings'],
        });

        let profileBannerSettingsImg = DOMHelper.makeObject('img', {
            src: CommonHelper.getImagePreviewUrl(data.user.cover_picture?.file_id ?? 0),
            classes: ['profile-banner']
        });

        profileBannerSettings.appendChild(profileBannerSettingsImg);

        profileHeaderSettings.appendChild(profileBannerSettings);

        let profileHeaderContentSettings = DOMHelper.makeObject('div', {
            classes: ['profile-header-content-settings']
        });

        profileHeaderSettings.appendChild(profileHeaderContentSettings);


        let profileAvatarWrapperSettings = DOMHelper.makeObject('div', {
            classes: ['profile-avatar-wrapper-settings']
        });

        let profileAvatar = DOMHelper.makeObject('img', {
            src: CommonHelper.getImagePreviewUrl(data.user.profile_picture.file_id),
            classes: ['profile-avatar']
        });

        profileAvatarWrapperSettings.appendChild(profileAvatar);

        console.log('BORDER: ', data.user.profile_picture.border);

        let profileAvatarFrameSettings = DOMHelper.makeObject('div', {
            classes: ['profile-avatar-frame', 'profile-avatar-frame-settings'],
            data: {
                'border-id': data.user.profile_picture.border?.file_id ?? 0
            },
            style: "background-image: url('" + CommonHelper.getImagePreviewUrl(data.user.profile_picture.border?.file_id ?? 0) + "')"
        });

        profileAvatarWrapperSettings.appendChild(profileAvatarFrameSettings);

        profileHeaderContentSettings.appendChild(profileAvatarWrapperSettings);

        profileForm.appendChild(profileHeaderSettings);

        let profileSettingsPictureButtonsContainer = DOMHelper.makeObject('div', {
            classes: ['profile-settings-picture-buttons-container']
        });

        profileForm.appendChild(profileSettingsPictureButtonsContainer);

        let profileCoverPictureActions = DOMHelper.makeObject('div', {
            classes: ['profile-cover-picture-actions']
        });

        profileSettingsPictureButtonsContainer.appendChild(profileCoverPictureActions);

        let profileCoverPictureHiddenInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: 'cover_picture_id',
            value: data.user.cover_picture?.file_id ?? 0
        });

        profileCoverPictureActions.appendChild(profileCoverPictureHiddenInput);

        let profileCoverPictureInput = DOMHelper.makeObject('input', {
            type: 'file',
            name: 'cover_picture',
            id: 'cover_picture_input',
            accept: 'image/*'
        });

        profileCoverPictureInput.addEventListener('change', (e) => {
            
            let filePreviewUrl = window.hellmione.config.urls.file.preview;

            let fileUploadHandler = new FileUploadHandler(
                {
                    upload: window.hellmione.config.urls.file.upload
                }, 
                csrfToken
            );
            
            let promises =fileUploadHandler.handleFileUpload(e.target.files);

            Promise.all(promises).then(response => {

                let data = response[0].data;

                profileBannerSettingsImg.src = filePreviewUrl.replace('0', data.id);

                //Remove previous hidden input
                profileCoverPictureHiddenInput.value = data.id;

            }).catch(error => {
                console.error(error);
            });
        });

        profileCoverPictureActions.appendChild(profileCoverPictureInput);

        let uploadCoverPictureButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione'],
            id: 'upload-cover-picture-button',
            innerHTML: 'Upload cover picture'
        });

        uploadCoverPictureButton.addEventListener('click', (e) => {
            e.preventDefault();
            profileCoverPictureInput.click();
        });

        profileCoverPictureActions.appendChild(uploadCoverPictureButton);

        let profilePictureActions = DOMHelper.makeObject('div', {
            classes: ['profile-picture-actions']
        });

        profileSettingsPictureButtonsContainer.appendChild(profilePictureActions);

        let profileAvatarInput = DOMHelper.makeObject('input', {
            type: 'file',
            name: 'profile_picture',
            id: 'profile_picture_input',
            accept: 'image/*',
            style: "display: none"
        });

        profileAvatarInput.addEventListener('change', (e) => {

            let filePreviewUrl = window.hellmione.config.urls.file.preview;

            let fileUploadHandler = new FileUploadHandler(
                {
                    upload: window.hellmione.config.urls.file.upload
                },
                csrfToken
            );

            let promises =fileUploadHandler.handleFileUpload(e.target.files);

            Promise.all(promises).then(response => {

                let data = response[0].data;
                profileAvatar.src = filePreviewUrl.replace('0', data.id);

                profilePictureHiddenInput.value = data.id;

            }).catch(error => {
                console.error(error);
            });
        });

        profilePictureActions.appendChild(profileAvatarInput);

        let uploadProfilePictureButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione'],
            innerHTML: 'Upload profile picture'
        });

        uploadProfilePictureButton.addEventListener('click', (e) => {
            e.preventDefault();
            profileAvatarInput.click();
        });

        let profilePictureHiddenInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: 'profile_picture_id',
            value: data.user.profile_picture.file_id
        });

        profilePictureActions.appendChild(profilePictureHiddenInput);

        profilePictureActions.appendChild(uploadProfilePictureButton);

        // ==== Borders ====

        let borderHiddenInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: 'profile_picture_border_id',
            value: data.user.profile_picture.border?.id ?? 0
        });

        profilePictureActions.appendChild(borderHiddenInput);

        let borderFormContainer = DOMHelper.makeObject('div', {
            classes: ['profile-settings-form-container', 'profile-form-border-container']
        });

        profileForm.appendChild(borderFormContainer);

        let borderLabel = DOMHelper.makeObject('label', {
            classes: ['profile-settings-label'],
            innerHTML: 'Profile Picture Borders'
        });

        borderFormContainer.appendChild(borderLabel);

        let profileBorderContainer = DOMHelper.makeObject('div', {
            id: 'border',
            classes: ['profile-border-container']
        });

        borderFormContainer.appendChild(profileBorderContainer);

        /**
         * Empty border
         */
        let emptyBorderItem = DOMHelper.makeObject('div', {
            classes: ['profile-border-item'],
            data: {
                'border-id': 0
            }
        });

        let emptyBorderItemImgContainer = DOMHelper.makeObject('div', {
            classes: ['border-item-img-container']
        });

        emptyBorderItem.appendChild(emptyBorderItemImgContainer);

        let emptyBorderItemDataContainer = DOMHelper.makeObject('div', {
            classes: ['border-item-data-container']
        });

        emptyBorderItem.appendChild(emptyBorderItemDataContainer);

        let emptyBorderItemName = DOMHelper.makeObject('span', {
            classes: ['border-item-name'],
            innerHTML: 'Empty border'
        });

        emptyBorderItemDataContainer.appendChild(emptyBorderItemName);

        let emptyBorderItemAuthor = DOMHelper.makeObject('span', {
            classes: ['border-item-author'],
            innerHTML: 'Hellmione'
        });

        emptyBorderItem.addEventListener('click', (e) => {
            e.preventDefault();
            profileAvatarFrameSettings.style.backgroundImage = '';
            profileAvatarFrameSettings.setAttribute('data-border-id', 0);
            borderHiddenInput.value = 0;
        })

        emptyBorderItemDataContainer.appendChild(emptyBorderItemAuthor);

        profileBorderContainer.appendChild(emptyBorderItem);

        /***
         * Borders from DB
         */
        data.borders.forEach(border => {

            let borderItem = DOMHelper.makeObject('div', {
                classes: ['profile-border-item'],
                data: {
                    'border-id': border.id
                }
            });

            let borderItemImgContainer = DOMHelper.makeObject('div', {
                classes: ['border-item-img-container']
            });

            borderItem.appendChild(borderItemImgContainer);

            let borderItemImg = DOMHelper.makeObject('img', {
                src: CommonHelper.getImagePreviewUrl(border.file_id),
                alt: border.name
            });

            borderItemImgContainer.appendChild(borderItemImg);

            let borderItemDataContainer = DOMHelper.makeObject('div', {
                classes: ['border-item-data-container']
            });

            borderItem.appendChild(borderItemDataContainer);

            let borderItemName = DOMHelper.makeObject('span', {
                classes: ['border-item-name'],
                innerHTML: border.name
            });

            borderItemDataContainer.appendChild(borderItemName);

            let borderItemAuthor = DOMHelper.makeObject('span', {
                classes: ['border-item-author'],
                innerHTML: border.author
            });

            borderItemDataContainer.appendChild(borderItemAuthor);

            borderItem.appendChild(borderItemDataContainer);

            borderItem.setAttribute('data-border-id', border.id);

            borderItem.addEventListener('click', function(e) {
                profileAvatarFrameSettings.style.backgroundImage = 'url(' + 'http://hellmione2.localhost/file/preview/' + border.file_id + ')';
                profileAvatarFrameSettings.setAttribute('data-border-id', border.id);

                borderHiddenInput.value = border.id;
            });

            profileBorderContainer.appendChild(borderItem);
        });

        // ======== Name ========

        let nameFormContainer = DOMHelper.makeObject('div', {
            classes: ['profile-settings-form-container', 'profile-form-name-container']
        });

        profileForm.appendChild(nameFormContainer);

        let nameLabel = DOMHelper.makeObject('label', {
            classes: ['profile-settings-label'],
            innerHTML: 'Name'
        });

        nameFormContainer.appendChild(nameLabel);

        let nameTextareaInput = DOMHelper.makeObject('textarea', {
            name: 'name',
            value: '',
            placeholder: 'name'
        });

        nameFormContainer.appendChild(nameTextareaInput);

        // ======== Title ========

        let titleFormContainer = DOMHelper.makeObject('div', {
            classes: ['profile-settings-form-container', 'profile-form-title-container']
        });

        profileForm.appendChild(titleFormContainer);

        let titleLabel = DOMHelper.makeObject('label', {
            classes: ['profile-settings-label'],
            innerHTML: 'Title'
        });

        titleFormContainer.appendChild(titleLabel);

        let titleTextareaInput = DOMHelper.makeObject('input', {
            classes: ['hellmione-generic-form-input'],
            type: 'text',
            name: 'title',
            id: 'title',
            value: data.user.title ?? '',
            placeholder: 'title'
        });

        titleFormContainer.appendChild(titleTextareaInput);

        // ======= Status text ========

        let statusFormContainer = DOMHelper.makeObject('div', {
            classes: ['profile-settings-form-container', 'profile-form-status-text-container']
        });

        let statusLabel = DOMHelper.makeObject('label', {
            classes: ['profile-settings-label'],
            innerHTML: 'Status text'
        });

        statusFormContainer.appendChild(statusLabel);

        let statusTextareaInput = DOMHelper.makeObject('input', {
            classes: ['hellmione-generic-form-input'],
            type: 'text',
            name: 'status_text',
            id: 'status_text',
            value: data.user.status_text ?? '',
            placeholder: 'Status text'
        });

        statusFormContainer.appendChild(statusTextareaInput);

        profileForm.appendChild(statusFormContainer);

        // ======== Save button ========

        //Save button
        let saveButton = DOMHelper.makeObject('button', {
            type: 'submit',
            classes: ['btn-hellmione'],
            innerHTML: 'Save'
        });

        profileForm.appendChild(saveButton);

        profileSettingsContainer.appendChild(profileForm);

        //Init ckEditor
        let nameEditor = ClassicEditor
            .create( nameTextareaInput, editorNanoConfig )
            .then( editor => {

                editor.setData(data.user.html_name);

                profileForm.addEventListener('submit', (event) => {
                    event.preventDefault();

                    let name = editor.getData();

                    let formData = new FormData(profileForm);
                    formData.append('_token', csrfToken);
                    formData.append('name', name);
                    formData.append('title', titleTextareaInput.value);

                    if(profilePictureHiddenInput != null){

                        formData.append('profile_picture_id', profilePictureHiddenInput.value);
                    }

                    axios.post(window.hellmione.config.urls.user.update, formData)
                    .then(response => {

                        if(response.data.error === false){
                            saveButton.style.backgroundColor = 'green';
                        } else {
                            saveButton.style.backgroundColor = 'red';
                        }
                    });
                });

            } )
            .catch( error => {
                console.error( error );
            } );

        return profileSettingsContainer;
    }
}