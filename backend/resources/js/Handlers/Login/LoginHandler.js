
import Window from '../../UI/Window/Common/Window';

export default class LoginHandler {

    _token = null;

    constructor(token) {
        this._token = token;
    }

    authenticate() {
        let loginButton = document.querySelector('button[id="login-submit"]');

        loginButton.addEventListener('click', (event) => {
            event.preventDefault();

            loginButton.classList.add('login-loading');

            let email = document.querySelector('input[name="email"]').value;
            let password = document.querySelector('input[name="password"]').value;

            let formData = new FormData();
            formData.append('email', email);
            formData.append('password', password);
            formData.append('_token', this._token);

            fetch('/login', {
                method: 'POST',
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.error === false) {
                    //loginButton.classList.remove('login-loading');
                    window.location.href = data.data.url;
                } else {

                    loginButton.classList.remove('login-loading');

                    let errorMessages = '';
                    data.data.messages.forEach(message => {
                        errorMessages += message + '<br>';
                    });

                    let modalContent = document.createElement('div');
                    modalContent.classList.add('modal-content');

                    let infoH5 = document.createElement('h5');
                    infoH5.classList.add('text-3xl');
                    infoH5.classList.add('font-semibold');
                    infoH5.innerHTML = errorMessages;

                    modalContent.appendChild(infoH5);

                    let windowModal = new Window({
                        title: 'Login Information',
                        content: modalContent,
                        footer: '',
                        id: 'login-modal',
                        class: 'login-modal',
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
                }
            });
        });
    }
}