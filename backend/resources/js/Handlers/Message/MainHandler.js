import editorConfig from "../../Config/ckeditor5-config.js";
import { ClassicEditor } from 'ckeditor5';
import CKEEvents from "../../Handlers/CKEditor/CKEEvents.js";
import CKEMentions from "../../Handlers/CKEditor/CKEMentions.js";
import ChatHandler from "./ChatHandler.js";
import ContextMenu from "../../Handlers/ContextMenu/Chat/ContextMenu.js";

export default class MainHandler {


    init() {

        let form = document.querySelector('form[name="message-form"]');

        if(window.mainMessageEditor == null || window.mainMessageEditor == undefined) {

            let chatContextMenu = new ContextMenu(document.querySelector('.context-menu'));
            chatContextMenu.Init();

            //CKEditor init
            editorConfig.mention = {
                feeds: [
                    {
                        marker: '@',
                        feed: CKEMentions.getFeedItems,
                        itemRenderer: CKEMentions.customItemRenderer
                    }
                ]
            };

            window.mainMessageEditor = ClassicEditor
                .create( document.querySelector( '#message' ), editorConfig )
                .then( editor => {
                    window.editor = editor;

                    CKEEvents.assignEvents(editor, form);

                    let messageHandler = new ChatHandler(form, {
                        container: document.querySelector('.message-list-container'),
                        currentUser: window.currentUser,
                        urls: window.hellmione.config.urls
                    });

                    messageHandler.init();
                } )
                .catch( error => {
                    console.error( error );
                } );
        }
    }
}