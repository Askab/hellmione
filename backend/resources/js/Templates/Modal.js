export default class Modal {

    constructor(title, content, footer, id, type = 'success') {
        this.title = title;
        this.content = content;
        this.footer = footer;
        this.id = id;
        this.type = type;
    }

    create(){
        let modal = document.createElement('div');
        modal.classList.add('modal');
        modal.id = this.id;

        let modalContent = document.createElement('div');
        modalContent.classList.add('modal-content');

        let modalHeader = document.createElement('div');
        modalHeader.classList.add('modal-header');
        modalHeader.classList.add('modal-header-' + this.type);

        let modalTitle = document.createElement('h3');
        modalTitle.classList.add('text-3xl');
        modalTitle.classList.add('font-semibold');
        modalTitle.textContent = this.title;

        let modalCloseButton = document.createElement('button');
        modalCloseButton.id = 'modal-close-button';
        modalCloseButton.innerHTML = '&times;';

        let modalCloseButtonIcon = document.createElement('i');
        modalCloseButtonIcon.classList.add('fa');
        modalCloseButtonIcon.classList.add('fa-times');
        modalCloseButton.appendChild(modalCloseButtonIcon);

        modalHeader.appendChild(modalTitle);
        modalHeader.appendChild(modalCloseButton);

        let modalBody = document.createElement('div');
        modalBody.classList.add('modal-body');
        modalBody.innerHTML = this.content;

        let modalFooter = document.createElement('div');
        modalFooter.classList.add('modal-footer');
        modalFooter.innerHTML = this.footer;

        modalContent.appendChild(modalHeader);
        modalContent.appendChild(modalBody);
        modalContent.appendChild(modalFooter);

        modal.appendChild(modalContent);

        return modal;
    }

    trigger() {
        document.querySelector('body').appendChild(this.create());

        /**
         * Click event
         */
        document.querySelector(`#${this.id}`)
        .addEventListener('click', (e) => {
            e.target.closest(`#${this.id}`).remove();
        });
    }

    close() {
        document.querySelector('${this.id}').remove();
    }
}