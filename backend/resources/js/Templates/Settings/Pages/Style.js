import DOMHelper from "../../../Helpers/DOMHelper";
import ThemesHandler from "../../../Handlers/Themes/ThemesHandler";
import Window from "../../../UI/Window/Common/Window";
import axios from "axios";

export default class Style {
 
    static content() {

        let styleSettingsContainer = DOMHelper.makeObject('div', {
            classes: ['style-settings-container']
        });

        let styleHeaderSettings = DOMHelper.makeObject('div', {
            classes: ['style-header-settings']
        });

        let styleHeader = DOMHelper.makeObject('h2', {
            classes: ['style-header'],
            innerHTML: 'Style'
        });

        styleHeaderSettings.appendChild(styleHeader);

        /**
         * Style selector select input
         */
        let styleSelectorSettings = DOMHelper.makeObject('div', {
            classes: ['style-selector-settings']
        });

        let styleSelectorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Theme'
        });

        let themes = window.currentUser.themes;

        let themesOptions = [];

        themes.forEach((theme) => {
            if(theme == null || theme == undefined || theme == '') return;

            themesOptions.push({value: theme.id, label: theme.name + (theme.is_system ? ' (System)' : '')});
        });

        let styleSelectorInput = DOMHelper.makeSelect('select', themesOptions, window.currentUser.theme.id);

        styleSelectorInput.addEventListener('change', () => {

            let themeId = styleSelectorInput.value;
            let selectedTheme = window.currentUser.themes[themeId];
            window.currentUser.theme = selectedTheme;

            console.log('new current theme', window.currentUser.theme);

            try{
                window.currentUser.theme.data = JSON
                    .parse(
                        window.currentUser.theme.data.data 
                        ?? window.currentUser.theme.data
                    );
            } catch(e) {
            }

            ThemesHandler.loadTheme(window.currentUser.theme);

            axios.post(window.hellmione.config.urls.theme.setActive, {
                id: themeId
            }).then(response => {

                if(response.data.error == false) {

                    setTimeout(() => {

                        Style.loadBodyGradientColors(bodyColorInputContainer, bodyInputColor, angleCurrentInput, bodyGradientPreview, animationSelectInput);
                        
                        document.querySelectorAll('.style-simple-color-settings-container input').forEach((input) => {
                            input.value = window.currentUser.theme.data.data[input.getAttribute('data-var').replace('--', '')];
                        });

                        document.querySelector('.default-style-theme-name-input').value = window.currentUser.theme.name;

                    }, 300);
                } else {

                    console.log(response.data.message);
                }
            });
        })

        //Delete theme
        let deleteThemeButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'delete-theme-button'],
            innerHTML: '<i class="fas fa-trash"></i>'
        });

        deleteThemeButton.addEventListener('click', () => {

            if(confirm('Are you sure you want to delete this theme?') == false) return;

            axios.post(window.hellmione.config.urls.theme.delete, {
                id: window.currentUser.theme.id
            }).then(response => {

                if(response.data.error == false) {

                    window.currentUser.themes[window.currentUser.theme.id] = null;
                    window.currentUser.theme = window.currentUser.themes[0];

                    window.location.reload();
                } else {

                    console.log(response.data.message);
                }
            });
        });

        styleSelectorSettings.appendChild(styleSelectorLabel);
        styleSelectorSettings.appendChild(styleSelectorInput);
        styleSelectorSettings.appendChild(deleteThemeButton);

        styleSettingsContainer.appendChild(styleHeaderSettings);

        styleSettingsContainer.appendChild(styleSelectorSettings);

        /**
         * container body
         */
        let styleBodySettings = DOMHelper.makeObject('div', {
            classes: ['style-body-settings']
        });

        /**
         * ==========================
         * BODY
         * ==========================
         */
        let bodyStyleInputLine = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let bodyStyleLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Body'
        });

        let addColorButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'add-color-button'],
            innerHTML: 'Add color'
        });

        let bodyColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-body-color-input-container']
        });

        addColorButton.addEventListener('click', () => {
            
            Style.addPlusColorInput(bodyColorInputContainer);
        });

        let bodyInputColor = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-body-color-input'],
            name: 'body_bg_color[]',
            data: {
                'var': '--bg-main-gradient',
            },
            value: document.documentElement.style.getPropertyValue('--bg-main-gradient')
        });

        Style.addInputEvent(bodyInputColor);

        bodyColorInputContainer.appendChild(bodyInputColor);

        bodyStyleInputLine.appendChild(bodyStyleLabel);
        bodyStyleInputLine.appendChild(addColorButton);
        bodyStyleInputLine.appendChild(bodyColorInputContainer);

        /**
         * Angle input
         */
        let angleInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-body-angle-input-line']
        });

        let angleLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Angle'
        });

        let angleInput = DOMHelper.makeObject('input', {
            type: 'range',
            classes: ['default-style-body-color-angle-input'],
            name: 'body_gradient_angle',
            data: {
                'var': '--bg-main-gradient-angle',
            },
            min: '0',
            max: '360',
            value: document.documentElement.style.getPropertyValue('--bg-main-gradient-angle')
        });

        let angleCurrentInput = DOMHelper.makeObject('input', {
            type: 'number',
            classes: ['style-body-angle-current-input'],
            name: 'body_gradient_angle_current',
            data: {
                'var': '--bg-main-gradient-angle',
            },
            min: '0',
            max: '360',
            step: '1',
            value: document.documentElement.style.getPropertyValue('--bg-main-gradient-angle')
        });

        Style.addInputEvent(angleInput);

        angleCurrentInput.addEventListener('input', () => {
            angleInput.value = angleCurrentInput.value;
            Style.refreshBodyColor();
        });

        /**
        * Body gradient preview
        */
        let bodyGradientPreviewContainer = DOMHelper.makeObject('div', {
            classes: ['style-body-gradient-preview-container']
        });

        let bodyGradientPreview = DOMHelper.makeObject('div', {
            classes: ['style-body-gradient-preview']
        });

        bodyGradientPreviewContainer.appendChild(bodyGradientPreview);

        /**
         * Animation select input
         */
        let animationSelectInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line', 'style-body-animation-select-line']
        });

        let animationSelectInputLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Animation'
        });

        animationSelectInputContainer.appendChild(animationSelectInputLabel);

        let animationSelectInput = DOMHelper.makeSelect('style-body-animation-select', [
            { label: 'None', value: 'none' },
            { label: 'Flow', value: 'theme-flow' },
            { label: 'Aurora', value: 'theme-aurora' },
            { label: 'Glitch', value: 'theme-glitch' },
        ], 'none');

        animationSelectInput.setAttribute('name', 'body_animation');

        animationSelectInput.addEventListener('change', (e) => {
            const body = document.body;
            const selectedAnim = e.target.value;
            //window.currentUser.settings.themes.body.animation = selectedAnim;
    
            // 1. Eltávolítjuk az összes lehetséges animációs osztályt
            body.classList.remove('theme-flow', 'theme-aurora', 'theme-glitch', 'theme-deep-sea');
            
            // 2. Ha nem a 'none'-t választotta, hozzáadjuk az újat
            if (selectedAnim !== 'none') {
                body.classList.add(selectedAnim);
                bodyGradientPreview.classList.add(selectedAnim);
                window.currentUser.theme.data.data.body.animationClass = selectedAnim;
            }
        });

        animationSelectInputContainer.appendChild(animationSelectInput);

        /**
         * Add inputs
         */
        styleBodySettings.appendChild(bodyStyleInputLine);

        angleInputContainer.appendChild(angleLabel);
        angleInputContainer.appendChild(angleInput);
        angleInputContainer.appendChild(angleCurrentInput);

        styleBodySettings.appendChild(angleInputContainer);
        styleBodySettings.appendChild(bodyGradientPreviewContainer);
        styleBodySettings.appendChild(animationSelectInputContainer);

        /**
         * ==========================
         * BODY END
         * ==========================
         */

        /**
         * ==========================
         * ACCENT START
         * ==========================
         */

        let styleAccentSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleAccentSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'Accent'
        });

        let accentColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let accentColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let accentColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-accent-color-input'],
            name: 'accent_color',
            data: {
                'var': '--accent-color',
            },
            value: document.documentElement.style.getPropertyValue('--accent-color')
        });

        Style.addInputEvent(accentColorInput);

        accentColorInputContainer.appendChild(accentColorLabel);
        accentColorInputContainer.appendChild(accentColorInput);

        styleAccentSettings.appendChild(styleAccentSettingsHeader);
        styleAccentSettings.appendChild(accentColorInputContainer);

        /**
         * ==========================
         * ACCENT END
         * ==========================
         */

        /**
         * ==========================
         * Message container start (--bg-main-message-container)
         * ==========================
         */

        let styleMessageContainerSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleMessageContainerSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'Message container'
        });

        let messageContainerColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let messageContainerColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let messageContainerColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-message-container-color-input'],
            name: 'message_container_color',
            data: {
                'var': '--bg-main-message-container',
            },
            value: document.documentElement.style.getPropertyValue('--bg-main-message-container')
        });

        Style.addInputEvent(messageContainerColorInput);

        messageContainerColorInputContainer.appendChild(messageContainerColorLabel);
        messageContainerColorInputContainer.appendChild(messageContainerColorInput);

        styleMessageContainerSettings.appendChild(styleMessageContainerSettingsHeader);
        styleMessageContainerSettings.appendChild(messageContainerColorInputContainer);

        /**
         * ==========================
         * Message container end
         * ==========================
         */

        /**
         * ==========================
         * Modal window 
         * - background (--bg-main-window)
         * - opacity (--opacity-window)
         * ==========================
         */

        let styleModalWindowSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleModalWindowSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'Modal window'
        });

        let modalWindowColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let modalWindowColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let modalWindowColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-modal-window-color-input'],
            name: 'modal_window_color',
            data: {
                'var': '--bg-main-window',
            },
            value: document.documentElement.style.getPropertyValue('--bg-main-window')
        });

        Style.addInputEvent(modalWindowColorInput);

        let modalWindowOpacityInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let modalWindowOpacityLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Opacity'
        });

        let modalWindowOpacityInput = DOMHelper.makeObject('input', {
            type: 'range',
            min: '0.10',
            max: '1',
            step: '0.01',
            classes: ['default-style-modal-window-opacity-input'],
            name: 'modal_window_opacity',
            data: {
                'var': '--opacity-window',
            },
            value: document.documentElement.style.getPropertyValue('--opacity-window')
        });

        Style.addInputEvent(modalWindowOpacityInput);

        modalWindowColorInputContainer.appendChild(modalWindowColorLabel);
        modalWindowColorInputContainer.appendChild(modalWindowColorInput);

        modalWindowOpacityInputContainer.appendChild(modalWindowOpacityLabel);
        modalWindowOpacityInputContainer.appendChild(modalWindowOpacityInput);

        styleModalWindowSettings.appendChild(styleModalWindowSettingsHeader);
        styleModalWindowSettings.appendChild(modalWindowColorInputContainer);
        styleModalWindowSettings.appendChild(modalWindowOpacityInputContainer);

        /**
         * ==========================
         * Modal window background end
         * ==========================
         */

        /**
         * ==========================
         * Group name color (--group-name-color)
         * ==========================
         */
        let styleGroupNameSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleGroupNameSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'Group name'
        });

        let groupNameColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let groupNameColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let groupNameColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-group-name-color-input'],
            name: 'group_name_color',
            data: {
                'var': '--group-name-color',
            },
            value: document.documentElement.style.getPropertyValue('--group-name-color')
        });

        Style.addInputEvent(groupNameColorInput);

        groupNameColorInputContainer.appendChild(groupNameColorLabel);
        groupNameColorInputContainer.appendChild(groupNameColorInput);

        styleGroupNameSettings.appendChild(styleGroupNameSettingsHeader);
        styleGroupNameSettings.appendChild(groupNameColorInputContainer);

        /**
         * ==========================
         * Group name color end
         * ==========================
         */

        /**
         * ==========================
         * Group title color (--group-title-color)
         * ==========================
         */
        let styleGroupTitleSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleGroupTitleSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'Group title'
        });

        let groupTitleColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let groupTitleColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let groupTitleColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-group-title-color-input'],
            name: 'group_title_color',
            data: {
                'var': '--group-title-color',
            },
            value: document.documentElement.style.getPropertyValue('--group-title-color')
        });

        Style.addInputEvent(groupTitleColorInput);

        groupTitleColorInputContainer.appendChild(groupTitleColorLabel);
        groupTitleColorInputContainer.appendChild(groupTitleColorInput);

        styleGroupTitleSettings.appendChild(styleGroupTitleSettingsHeader);
        styleGroupTitleSettings.appendChild(groupTitleColorInputContainer);

        /**
         * ==========================
         * Group title color end
         * ==========================
         */

        /**
         * ==========================
         * My message color (--my-message-color)
         * ==========================
         */
        let styleMyMessageSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleMyMessageSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'My message'
        });

        let myMessageColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let myMessageColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let myMessageColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-my-message-color-input'],
            name: 'my_message_color',
            data: {
                'var': '--my-message-color',
            },
            value: document.documentElement.style.getPropertyValue('--my-message-color')
        });

        Style.addInputEvent(myMessageColorInput);

        myMessageColorInputContainer.appendChild(myMessageColorLabel);
        myMessageColorInputContainer.appendChild(myMessageColorInput);

        styleMyMessageSettings.appendChild(styleMyMessageSettingsHeader);
        styleMyMessageSettings.appendChild(myMessageColorInputContainer);

        /**
         * ==========================
         * My message color end
         * ==========================
         */

        /**
         * ==========================
         * Other's message color (--other-message-color)
         * ==========================
         */
        let styleOtherMessageSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleOtherMessageSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: "Other's message"
        });

        let otherMessageColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let otherMessageColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let otherMessageColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-other-message-color-input'],
            name: 'other_message_color',
            data: {
                'var': '--other-message-color',
            },
            value: document.documentElement.style.getPropertyValue('--other-message-color')
        });

        Style.addInputEvent(otherMessageColorInput);

        otherMessageColorInputContainer.appendChild(otherMessageColorLabel);
        otherMessageColorInputContainer.appendChild(otherMessageColorInput);

        styleOtherMessageSettings.appendChild(styleOtherMessageSettingsHeader);
        styleOtherMessageSettings.appendChild(otherMessageColorInputContainer);

        /**
         * ==========================
         * Other's message color end
         * ==========================
         */

        /**
         * ==========================
         * User title brackets color (--title-brackets-color)
         * ==========================
         */
        let styleUserTitleBracketsSettings = DOMHelper.makeObject('div', {
            classes: ['style-simple-color-settings-container']
        });

        let styleUserTitleBracketsSettingsHeader = DOMHelper.makeObject('div', {
            classes: ['style-settings-header'],
            innerHTML: 'User title brackets'
        });

        let userTitleBracketsColorInputContainer = DOMHelper.makeObject('div', {
            classes: ['style-input-line']
        });

        let userTitleBracketsColorLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Color'
        });

        let userTitleBracketsColorInput = DOMHelper.makeObject('input', {
            type: 'color',
            classes: ['default-style-user-title-brackets-color-input'],
            name: 'user_title_brackets_color',
            data: {
                'var': '--title-brackets-color',
            },
            value: document.documentElement.style.getPropertyValue('--title-brackets-color')
        });

        Style.addInputEvent(userTitleBracketsColorInput);

        userTitleBracketsColorInputContainer.appendChild(userTitleBracketsColorLabel);
        userTitleBracketsColorInputContainer.appendChild(userTitleBracketsColorInput);

        styleUserTitleBracketsSettings.appendChild(styleUserTitleBracketsSettingsHeader);
        styleUserTitleBracketsSettings.appendChild(userTitleBracketsColorInputContainer);

        /**
         * ==========================
         * User title brackets color end
         * ==========================
         */


        styleSettingsContainer.appendChild(styleBodySettings);
        styleSettingsContainer.appendChild(styleAccentSettings);
        styleSettingsContainer.appendChild(styleMessageContainerSettings);
        styleSettingsContainer.appendChild(styleModalWindowSettings);
        styleSettingsContainer.appendChild(styleGroupNameSettings);
        styleSettingsContainer.appendChild(styleGroupTitleSettings);
        styleSettingsContainer.appendChild(styleMyMessageSettings);
        styleSettingsContainer.appendChild(styleOtherMessageSettings);
        styleSettingsContainer.appendChild(styleUserTitleBracketsSettings);

        /**
         * Theme name
         */
        let styleThemeNameContainer = DOMHelper.makeObject('div', {
            classes: ['style-theme-name-container']
        });

        let styleThemeNameLabel = DOMHelper.makeObject('div', {
            classes: ['style-label'],
            innerHTML: 'Theme name'
        });

        let styleThemeNameInput = DOMHelper.makeObject('input', {
            type: 'text',
            classes: ['default-style-theme-name-input', 'hellmione-generic-form-input'],
            name: 'name',
            value: window.currentUser.theme.name
        });

        styleThemeNameContainer.appendChild(styleThemeNameLabel);
        styleThemeNameContainer.appendChild(styleThemeNameInput);

        styleSettingsContainer.appendChild(styleThemeNameContainer);

        /**
         * Save theme
         */
        let styleSaveThemeButton = DOMHelper.makeObject('button', {
            classes: ['style-save-theme-button', 'btn-hellmione'],
            innerHTML: 'Save theme'
        });

        styleSaveThemeButton.addEventListener('click', () => {
            Style.saveTheme();
        });

        styleSettingsContainer.appendChild(styleSaveThemeButton);

        /**
         * Load colors
         */
        Style.loadBodyGradientColors(bodyColorInputContainer, bodyInputColor, angleCurrentInput, bodyGradientPreview, animationSelectInput);

        return styleSettingsContainer;
    }

    static addInputEvent(inputObject) {

        inputObject.addEventListener('input', () => {

            let cssVar = inputObject.getAttribute('data-var');
            
            if(cssVar == '--bg-main-gradient'){

                Style.refreshBodyColor();
            } else if(cssVar == '--bg-main-gradient-angle') {
                
                document.querySelector('.style-body-angle-current-input').value = inputObject.value;
                document.documentElement.style.setProperty(cssVar, inputObject.value);
                Style.refreshBodyColor();
            } else {
                window.currentUser.theme.data.data[cssVar.replace('--', '')] = inputObject.value;
                document.documentElement.style.setProperty(cssVar, inputObject.value);
            }
        });
    }

    static refreshBodyColor() {

        let angle = document.querySelector('.style-body-angle-current-input').value;

        if(angle == undefined || angle == null || angle == ''){

            let style = getComputedStyle(document.documentElement);
            angle = style.getPropertyValue('--bg-main-gradient-angle').trim();
        }

        console.log('angle', angle);

        let cssVar = '--bg-main-gradient';

        let colors = [];

        document.querySelectorAll('input[name="body_bg_color[]"]').forEach((input) => {
            colors.push(input.value);
        });

        window.currentUser.theme.data.data.body.gradient = {colors: colors, angle: angle};

        let preview = document.querySelector('.style-body-gradient-preview');

        let gradient = `linear-gradient(${angle}deg, ${colors.join(', ')})`;

        preview.style.background = gradient;

        console.log(gradient);

        document.documentElement.style.setProperty(cssVar, gradient);
    }

    static addPlusColorInput(bodyColorInputContainer, value = null) {

        let addedBodyInputColorContainer = DOMHelper.makeObject('div', {
               classes: ['style-body-color-container'] 
            });

            let addedBodyInputColor = DOMHelper.makeObject('input', {
                type: 'color',
                name: 'body_bg_color[]',
                data: {
                    'var': '--bg-main-gradient',
                },
                value: value ?? '#ffffff'
            });

            let removeColorButton = DOMHelper.makeObject('button', {
                classes: ['remove-color-button'],
                innerHTML: '<i class="fas fa-times"></i>'
            });

            removeColorButton.addEventListener('click', () => {
                addedBodyInputColorContainer.remove();
                Style.refreshBodyColor();
            });

            addedBodyInputColorContainer.appendChild(addedBodyInputColor);
            addedBodyInputColorContainer.appendChild(removeColorButton);

            bodyColorInputContainer.appendChild(addedBodyInputColorContainer);

            Style.addInputEvent(addedBodyInputColor);
    }

    static loadBodyGradientColors(bodyColorInputContainer, bodyInputColor, angleCurrentInput, bodyGradientPreview, animationSelectInput) {

        let colors = [];

        console.log('--bg-main-gradient',document.documentElement.style.getPropertyValue('--bg-main-gradient'));

        //Clean previous colors
        document.querySelectorAll('.style-body-color-container').forEach(element => {
            element.remove();
        });

        let gradFirstColor = true;

        document.documentElement.style.getPropertyValue('--bg-main-gradient').split(', ').forEach((color, index) => {

            let colorValue = color.replace(')', '');
            colors.push(colorValue);

            if(color.includes('deg')){
                return;
            }

            if(gradFirstColor == true){

                bodyInputColor.value = colorValue;
                gradFirstColor = false;
            } else {

                Style.addPlusColorInput(bodyColorInputContainer, colorValue);
            }

            console.log('grad-color', colorValue);
        });

        let style = getComputedStyle(document.documentElement);
        let angle = document.documentElement.style.getPropertyValue('--bg-main-gradient-angle');

        if(angle == undefined || angle == null || angle == ''){
            angle = style.getPropertyValue('--bg-main-gradient-angle').trim();
        }

        let gradient = `${colors.join(', ')})`;

        if(gradient.split('-')[0] != 'linear'){
            gradient = `linear-gradient(${angle}deg, ${colors.join(', ')})`;
        }

        console.log('body grad:', gradient);

        bodyGradientPreview.style.background = gradient;

        let themeData = window.currentUser.theme.data.data ?? window.currentUser.theme.data;

        if(themeData.body.animationClass != ''){

            bodyGradientPreview.classList.add(themeData.body.animationClass);
            animationSelectInput.value = themeData.body.animationClass;
        }

        angleCurrentInput.value = angle;
    }

    static saveTheme() {

        let theme = window.currentUser.theme;

        theme.name = document.querySelector('.default-style-theme-name-input').value;
        theme.data = window.currentUser.theme.data;

        axios.post(window.hellmione.config.urls.theme.create, {
            name: theme.name,
            data: JSON.stringify(theme.data)
        }).then(response => {
            //console.log(response);

            let modalContent = document.createElement('div');
            modalContent.classList.add('modal-content');

            let infoH5 = document.createElement('h5');
            infoH5.classList.add('text-3xl');
            infoH5.classList.add('font-semibold');
            infoH5.textContent = response.data.message;

            modalContent.appendChild(infoH5);

            let windowModal = new Window({
                title: 'Password Reset Information',
                content: modalContent,
                footer: '',
                id: 'password-reset-modal',
                class: 'password-reset-modal',
                style: {
                    width: '300px',
                    height: '220px',
                    color: 'white'
                }
            });

            windowModal.setSubmitEvent(
                () => {
                    windowModal.close();
                }
            );

            windowModal.open();
        });
    }
}