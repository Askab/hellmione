export default class Window {

    config = {
        title: '',
        content: {},
        footer: '',
        id: '',
        class: '',
        type: 'normal',
        /*style: {
            width: '600px',
            height: '400px'
        },*/
        data: {

        },
        events: {
            
        },
        hasOKButton: true
    };

    constructor(config) {
        this.config  = {...this.config, ...config};
    }

    open() {

        if(document.getElementById(this.config.id) != null || document.querySelector(this.config.class) != null){
            this.close();
        }

        //Blurred background
        let windowBackground = document.createElement('div');
        windowBackground.classList.add('blurred-window-background');
        windowBackground.addEventListener('click', () => {
            this.close();
        });

        document.body.append(windowBackground);

        //Container
        let container = document.createElement('div');
        container.id = this.config.id;
        container.classList.add('window-container');
        container.classList.add(this.config.class);
        container.classList.add(this.config.type);
        container.style.width = this.config.style?.width ?? '';
        container.style.height = this.config.style?.height ?? '';
        container.style.color = this.config.style?.color ?? '';

        if(this.config.type == 'error'){
            container.classList.add('window-error');
        }

        if(this.config.data != null){

            Object.keys(this.config.data).forEach(key => {
                container.dataset[key] = this.config.data[key];
            });
        }

        //Header
        let header = document.createElement('div');
        header.classList.add('window-header');

        //Title
        let title = document.createElement('span');
        title.classList.add('font-semibold');
        title.textContent = this.config.title;
        header.appendChild(title);

        //Close button
        let closeButton = document.createElement('button');
        closeButton.classList.add('window-close-button');
        closeButton.innerHTML = '&times;';
        closeButton.addEventListener('click', () => {
            this.close();
        });

        header.appendChild(closeButton);

        //Content
        let content = document.createElement('div');
        content.classList.add('window-content');
        
        if(this.config.content != null){
            content.appendChild(this.config.content);
        }

        //Footer
        let footer = document.createElement('div');
        footer.classList.add('window-footer');

        //Footer buttons
        let footerButtons = document.createElement('div');
        footerButtons.classList.add('window-footer-buttons');

        if(this.config.hasOKButton){

            if(this.config.events?.submit == null || this.config.events.submit == undefined){
                this.config.events.submit = () => {
                    this.close();
                };
            }

            //OK Button
            let footerButton = document.createElement('button');
            footerButton.classList.add('window-footer-button-ok');
            footerButton.textContent = 'OK';
            footerButton.addEventListener('click', this.config.events.submit);
            footerButtons.appendChild(footerButton);

            footer.appendChild(footerButtons);
        }

        container.addEventListener('keyup', (e) => {

            if(e.key === 'Escape') {
                this.close();
            }
        });

        //Append
        container.appendChild(header);
        container.appendChild(content);
        container.appendChild(footer);
        document.body.appendChild(container);
    }

    close() {
        document.getElementById(this.config.id).remove();
        document.querySelector('.blurred-window-background').remove();
    }

    setSubmitEvent(callback) {
        this.config.events = {};
        this.config.events.submit = callback;
    }
}