import axios from "axios";
import Window from '/resources/js/UI/Window/Common/Window.js';

export default class ForgotPasswordHandler {

    submit() {
        let email = document.querySelector('input[name="email"]').value;

        axios.post('/forgot-password', {
            email: email
        }).then(response => {

            let modalContent = document.createElement('div');
            modalContent.classList.add('modal-content');

            let infoH5 = document.createElement('h5');
            infoH5.classList.add('text-3xl');
            infoH5.classList.add('font-semibold');
            infoH5.textContent = response.data.data.messages[0];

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
                },
                hasOKButton: false
            });

            windowModal.open();

        }).catch(error => {
            console.log(error);
        });
    }

    submitReset() {
        let email = document.querySelector('input[name="email"]').value;
        let password = document.querySelector('input[name="password"]').value;
        let password_confirm = document.querySelector('input[name="password_confirm"]').value;
        let token = document.querySelector('input[name="token"]').value;

        axios.post('/reset-password', {
            email: email,
            password: password,
            password_confirm: password_confirm,
            token: token
        }).then(response => {

            let modalContent = document.createElement('div');
            modalContent.classList.add('modal-content');

            let infoH5 = document.createElement('h5');
            infoH5.classList.add('text-3xl');
            infoH5.classList.add('font-semibold');
            infoH5.textContent = response.data.data.messages[0];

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
                    window.location.href = '/login';
                }
            );

            windowModal.open();

        }).catch(error => {
            console.log(error);
        });
    }
}