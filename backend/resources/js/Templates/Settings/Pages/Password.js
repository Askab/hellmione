import axios from "axios";
import DOMHelper from "../../../Helpers/DOMHelper";

export default class Password {

    static content() {

        let passwordSettingsContainer = DOMHelper.makeObject('div', {
            classes: ['password-settings-container']
        });

        let passwordForm = DOMHelper.makeObject('form', {
            name: 'password-form',
            action: window.hellmione.config.urls.user.update,
            method: 'POST'
        });

        let csrfInput = DOMHelper.makeObject('input', {
            type: 'hidden',
            name: '_token',
            value: document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            autocomplete: 'off'
        });

        passwordForm.appendChild(csrfInput);

        let passwordHeaderSettings = DOMHelper.makeObject('div', {
            classes: ['password-header-settings']
        });

        let passwordHeader = DOMHelper.makeObject('div', {
            classes: ['password-header'],
            innerHTML: 'Password'
        });

        passwordHeaderSettings.appendChild(passwordHeader);

        passwordSettingsContainer.appendChild(passwordHeaderSettings);

        /**
         * Inputs
         */

        //Old password
        let passwordInputContainer = DOMHelper.makeObject('div', {
            classes: ['password-input-container']
        });

        let passwordInputWrapper = DOMHelper.makeObject('div', {
            classes: ['password-input-wrapper']
        });

        let passwordInput = DOMHelper.makeObject('input', {
            classes: ['hellmione-generic-form-input'],
            placeholder: 'Old password',
            type: 'password',
            name: 'current_password',
            autocomplete: 'off'
        });

        passwordInputWrapper.appendChild(passwordInput);

        passwordInputContainer.appendChild(passwordInputWrapper);

        passwordForm.appendChild(passwordInputContainer);

        //Password strength meter
        let passwordStrengthMeterContainer = DOMHelper.makeObject('div', {
            classes: ['password-strength-meter-container']
        });

        passwordForm.appendChild(passwordStrengthMeterContainer);

        let passwordStrengthMeter = DOMHelper.makeObject('div', {
            classes: ['password-strength-meter']
        });

        passwordStrengthMeterContainer.appendChild(passwordStrengthMeter);

        passwordForm.appendChild(passwordStrengthMeterContainer);

        //New password
        let newPasswordInputContainer = DOMHelper.makeObject('div', {
            classes: ['password-input-container']
        });

        let newPasswordInputWrapper = DOMHelper.makeObject('div', {
            classes: ['password-input-wrapper']
        });

        let newPasswordInput = DOMHelper.makeObject('input', {
            classes: ['hellmione-generic-form-input'],
            placeholder: 'New password',
            type: 'password',
            name: 'new_password',
            autocomplete: 'off'
        });

        newPasswordInput.addEventListener('keyup', (e) => {
            Password.updatePasswordStrengthMeter(e.target.value, passwordStrengthMeter);
        });

        newPasswordInputWrapper.appendChild(newPasswordInput);

        newPasswordInputContainer.appendChild(newPasswordInputWrapper);

        passwordForm.appendChild(newPasswordInputContainer);

        //Confirm password
        let confirmPasswordInputContainer = DOMHelper.makeObject('div', {
            classes: ['password-input-container']
        });

        let confirmPasswordInputWrapper = DOMHelper.makeObject('div', {
            classes: ['password-input-wrapper']
        });

        let confirmPasswordInput = DOMHelper.makeObject('input', {
            classes: ['hellmione-generic-form-input'],
            placeholder: 'Confirm new password',
            type: 'password',
            name: 'new_password_confirmation',
            autocomplete: 'off'
        });

        confirmPasswordInputWrapper.appendChild(confirmPasswordInput);

        confirmPasswordInputContainer.appendChild(confirmPasswordInputWrapper);

        passwordForm.appendChild(confirmPasswordInputContainer);

        //Submit button
        let passwordSubmitButtonContainer = DOMHelper.makeObject('div', {
            classes: ['password-submit-button-container']
        });

        let passwordSubmitButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'password-submit-button'],
            innerHTML: 'Save'
        });

        passwordSubmitButton.addEventListener('click', (e) => {
            e.preventDefault();
            
            axios.post(
                window.hellmione.config.urls.user.passwordUpdate, 
                new FormData(document.querySelector('form[name="password-form"]'))
            )
            .then((response) => {

                if(response.data.data == 0 && response.data.error == false) {
                    passwordSubmitButton.style.backgroundColor = 'green';

                    alert('Password updated successfully.');
                } else {
                    passwordSubmitButton.style.backgroundColor = 'red';

                    alert('Password update failed.');
                }
            });
        });

        passwordSubmitButtonContainer.appendChild(passwordSubmitButton);

        passwordForm.appendChild(passwordSubmitButtonContainer);

        passwordSettingsContainer.appendChild(passwordForm);

        return passwordSettingsContainer;
    }

    static updatePasswordStrengthMeter(value, passwordStrengthMeter) {

        let score = 0;

        if(value.length > 16) score += 20;
        if(/[a-z]/.test(value)) score += 20;
        if(/[A-Z]/.test(value)) score += 20;
        if(/[0-9]/.test(value)) score += 20;
        if(/[^A-Za-z0-9]/.test(value)) score += 20;

        passwordStrengthMeter.style.width = `${score}%`;

        if(score >= 100) {
            passwordStrengthMeter.style.backgroundColor = 'green';
        }

        if(score >= 60 && score <= 80) {
            passwordStrengthMeter.style.backgroundColor = 'yellow';
        }

        if(score >= 40 && score < 60) {
            passwordStrengthMeter.style.backgroundColor = 'orange';
        }

        if(score < 40) {
            passwordStrengthMeter.style.backgroundColor = 'red';
        }
    }
}