import DOMHelper from "../../../Helpers/DOMHelper";
import axios from "axios";

export default class Emoticons {


    static content() {

        let emoticonsSettingsContainer = DOMHelper.makeObject('div', {
            classes: ['emoticons-settings-container']
        });

        /**
         * Header emoticons
         */

        let emoticonsHeader = DOMHelper.makeObject('div', {
            classes: ['emoticons-header'],
        });

        let addEmoticonButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'add-emoticon-button'],
            innerHTML: '<i class="fas fa-plus"></i>'
        });

        addEmoticonButton.addEventListener('click', (e) => {
            e.preventDefault();

            let emoticonContainer = Emoticons.createEmoticonBlock({});

            //emoticonsBody.appendChild(emoticonContainer);

            emoticonsBody.insertBefore(emoticonContainer, emoticonsBody.firstChild);
        });

        emoticonsHeader.appendChild(addEmoticonButton);

        emoticonsSettingsContainer.appendChild(emoticonsHeader);

        /**
         * Body emoticons
         */

        let emoticonsBody = DOMHelper.makeObject('div', {
            classes: ['emoticons-body']
        });

        emoticonsSettingsContainer.appendChild(emoticonsBody);

        /**
         * Load emoticons
         */
        axios
            .get(window.hellmione.config.urls.emoji.list)
            .then((response) => {

                let emoticons = response.data.data;

                emoticons.forEach((emoticon) => {

                    let emoticonContainer = Emoticons.createEmoticonBlock(emoticon);

                    emoticonsBody.appendChild(emoticonContainer);
                });
            });

        return emoticonsSettingsContainer;
    }

    static createEmoticonBlock(emoticon) {

        let emoticonContainer = DOMHelper.makeObject('div', {
            classes: ['emoticon-container']
        });

        // Hidden ID input
        let emoticonIdInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: 'emoticon_id',
            value: emoticon.id ?? '0'
        });

        emoticonContainer.appendChild(emoticonIdInput);

        let emoticonImage = DOMHelper.makeObject('img', {
            src: window.hellmione.config.urls.file.preview.replace('0', emoticon.file_id ?? '0')
        });

        let emoticonName = DOMHelper.makeObject('input', {
            classes: ['emoticon-name'],
            value: emoticon.name ?? '',
            placeholder: 'Emoticon name',
            type: 'text',
            name: 'emoticon_name'
        });

        emoticonName.addEventListener('keyup', (e) => {
            emoticonSaveButton.style.display = 'block';
        });

        emoticonContainer.appendChild(emoticonImage);

        emoticonContainer.appendChild(emoticonName);

        /**
         * CRUD emoticon
         */

        //Hidden input
        let emoticonHiddenInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: 'emoticon_file_id',
            value: emoticon.file_id ?? ''
        });

        //Special file input
        let emoticonFileInput = DOMHelper.makeSimpleFileUploader({
            classes: ['emoticon-file-input'],
            accept: 'image/*',
            onSuccess: (response) => {

                let data = response[0].data;

                emoticonImage.src = window.hellmione.config.urls.file.preview.replace('0', data.id);

                //Remove previous hidden input
                emoticonHiddenInput.value = data.id;
            }
        });

        /*
        * Action buttons
        */
        let emoticonActionButtonsContainer = DOMHelper.makeObject('div', {
            classes: ['emoticon-action-buttons-container']
        });

        //===================== Change emoticon
        let emoticonChangeButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'emoticon-change-button'],
            innerHTML: '<i class="fas fa-image"></i>'
        });

        emoticonChangeButton.addEventListener('click', () => {
            emoticonFileInput.click();
            emoticonSaveButton.style.display = 'block';
        });

        emoticonActionButtonsContainer.appendChild(emoticonChangeButton);

        //===================== Save
        let emoticonSaveButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'emoticon-save-button'],
            innerHTML: '<i class="fas fa-save"></i>',
            style: 'display: none'
        });

        emoticonSaveButton.addEventListener('click', () => {
            //Send request
            let url = emoticonIdInput.value === '0' 
                    ? window.hellmione.config.urls.emoji.create 
                    : window.hellmione.config.urls.emoji.update;

            axios.post(url, {
                id: emoticonIdInput.value,
                name: emoticonName.value,
                file_id: emoticonHiddenInput.value
            }).then(response => {

                if(emoticonIdInput.value === '0') {
                    emoticonIdInput.value = response.data.data.id;
                }

                emoticonSaveButton.style.display = 'none';

            }).catch(error => {
                console.log(error);
            });
        });

        // ===================== Delete
        let emoticonDeleteButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'emoticon-delete-button'],
            innerHTML: '<i class="fas fa-trash-alt"></i>'
        });

        emoticonActionButtonsContainer.appendChild(emoticonDeleteButton);

        emoticonDeleteButton.addEventListener('click', () => {

            if(emoticonIdInput.value === '0') {
                emoticonContainer.remove();
                return;
            }

            if(confirm('Are you sure you want to delete this emoticon?') === false) {
                return;
            }

            axios.post(window.hellmione.config.urls.emoji.delete, {
                id: emoticonIdInput.value
            }).then(response => {
                console.log(response.data);

                emoticonContainer.remove();
            }).catch(error => {
                console.log(error);
            });
        });

        emoticonActionButtonsContainer.appendChild(emoticonSaveButton);

        emoticonContainer.appendChild(emoticonActionButtonsContainer);

        return emoticonContainer;
    }
}