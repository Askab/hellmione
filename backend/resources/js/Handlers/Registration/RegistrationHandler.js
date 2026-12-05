import axios from "axios";
import Window from '/resources/js/UI/Window/Common/Window.js';

export default class RegistrationHandler {

    submit() {
        
        let name = document.querySelector('input[name="name"]').value;
        let email = document.querySelector('input[name="email"]').value;
        let password = document.querySelector('input[name="password"]').value;
        let password_confirm = document.querySelector('input[name="password_confirm"]').value;

        axios.post('/register', {
            name: name,
            email: email,
            password: password,
            password_confirm: password_confirm,
        }).then(response => {

            let modalContent = document.createElement('div');
            modalContent.classList.add('modal-content');

            let infoH5 = document.createElement('h5');
            infoH5.classList.add('text-3xl');
            infoH5.classList.add('font-semibold');
            infoH5.textContent = response.data.data.messages[0];

            modalContent.appendChild(infoH5);

            let windowModal = new Window({
                title: 'Registration Information',
                content: modalContent,
                footer: '',
                id: 'registration-modal',
                class: 'registration-modal',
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