import FileUploadHandler from "../Handlers/File/Upload/FileUploadHandler";

export default class DOMHelper {

    static scrollToBottom(selector) {

        var messageList = document.querySelector(selector);
        //messageList.scroll({ top: messageList.scrollHeight + 40, behavior: 'smooth' });
        messageList.scrollTop = messageList.scrollHeight;
    }

    static scrollTo(selector, offset) {
        
        var messageList = document.querySelector(selector);
        messageList.scroll({ top: offset, behavior: 'smooth' });
    }

    static getOffset(el) {
        const rect = el.getBoundingClientRect();
        return {
            left: rect.left + window.scrollX,
            top: rect.top + window.scrollY
        };
    }

    static playSoundEffect(effect) {
        const audio = new Audio('/assets/wav/' + effect);
        audio.volume = 0.5;
        audio.play();
    }

    static makeObject(tag, attributes, events, children) {

        const element = document.createElement(tag);

        //Classes
        if(attributes.classes) {
            attributes.classes.forEach(className => {
                element.classList.add(className);
            });
        }

        //Styles
        if(attributes.style) {
            //element.style = attributes.style;
            /*Object.keys(attributes.style).forEach(key => {
                element.style[key] = attributes.style[key];
            });*/
            element.setAttribute('style', attributes.style);
        }

        //Data
        if(attributes.data) {
            Object.keys(attributes.data).forEach(key => {
                element.setAttribute('data-' + key, attributes.data[key]);
            });
        }

        //innerHTML
        if(attributes.innerHTML) {
            element.innerHTML = attributes.innerHTML;
        }

        delete attributes.data;
        delete attributes.classes;
        delete attributes.style;
        delete attributes.innerHTML;

        if(Object.keys(attributes).length > 0) {
            
            Object.keys(attributes).forEach(key => {
                
                element.setAttribute(key, attributes[key]);
            });
        }

        if(events) {

            Object.keys(events).forEach(key => {
                element.addEventListener(key, events[key]);
            });
        }

        if(children != null) {
            children.forEach(child => {
                element.appendChild(child);
            });
        }

        return element;
    }

    static makeSimpleFileUploader(settings) {

        const input = document.createElement('input');
        input.type = 'file';
        input.accept = settings.accept;
        input.multiple = false; // settings.multiple;

        settings.classes.forEach(className => {
            input.classList.add(className);
        });

        if(settings.style) {
            Object.keys(settings.style).forEach(key => {
                input.style[key] = settings.style[key];
            });
        }

        if(settings.data) {
            Object.keys(settings.data).forEach(key => {
                input.setAttribute('data-' + key, settings.data[key]);
            });
        }

        if(settings.attributes) {
            Object.keys(settings.attributes).forEach(key => {
                input.setAttribute(key, settings.attributes[key]);
            });
        }

        if(settings.onChange == null || settings.onChange == undefined) {

            settings.onChange = (e) => {

                let filePreviewUrl = window.hellmione.config.urls.file.preview;

                let fileUploadHandler = new FileUploadHandler(
                    {
                        upload: window.hellmione.config.urls.file.upload
                    }, 
                    window.hellmione.config.token
                );
                
                let promises = fileUploadHandler.handleFileUpload(e.target.files);

                /**
                 * response => {

                    let data = response[0].data;

                    profileBannerSettingsImg.src = filePreviewUrl.replace('0', data.id);

                    //Remove previous hidden input
                    profileCoverPictureHiddenInput.value = data.id;

                }
                 */

                Promise.all(promises)
                    .then(settings.onSuccess)
                    .catch(error => {
                        console.error(error);
                    });
            };
        }

        input.addEventListener('change', settings.onChange);

        return input;
    }

    static makeSelect(selector, options, selected) {
        
        const select = document.createElement('select');
        select.classList.add(selector);

        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option.value;
            optionElement.innerHTML = option.label;
            if(option.value == selected) {
                optionElement.selected = true;
            }
            select.appendChild(optionElement);
        });

        return select;
    }
}