import axios from "axios";
import Menu from "../../Templates/Settings/Menu";
import Window from "../../UI/Window/Common/Window";

export default class SettingsHandler {

    settingsWindow = null;

    constructor() {}

    menu() {

        axios.post(window.hellmione.config.urls.settings.menu)
            .then(response => {

                let menuObject = new Menu(response.data.menu);
                let menuContainer = menuObject.content();

                this.settingsWindow = new Window({
                    title: 'Settings',
                    content: menuContainer,
                    footer: '',
                    id: 'settings-modal',
                    class: 'settings-modal',
                    style: {
                        width: '800px',
                        height: '700px'
                    },
                    hasOKButton: false
                });

                this.settingsWindow.open();
            })
            .catch(error => {
                console.log(error);
            });        
    }
}