import MessageBlock from "../../../../Templates/Messages/MessageBlock";

export default class WindowUserFiles {

    static build(files) {

        //Container
        let container = document.createElement('div');
        container.classList.add('window-user-files-container');

        let messageBlock = new MessageBlock();
        

        files.forEach(file => {

            container.appendChild(messageBlock.content(file, null));
        });

        return container;
    }
}