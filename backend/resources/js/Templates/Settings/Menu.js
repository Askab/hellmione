import DOMHelper from "../../Helpers/DOMHelper";
import CommonHelper from "../../Helpers/CommonHelper";
import axios from "axios";

//Pages
import Profile from "./Pages/Profile";
import Password from "./Pages/Password";
import Style from "./Pages/Style";
import Emoticons from "./Pages/Emoticons";
import Logout from "./Pages/Logout";

export default class Menu {

    methodMap = {
        'Profile' : Profile.content,
        'Password' : Password.content,
        'Style' : Style.content,
        'Emoticons' : Emoticons.content,
        'Logout' : Logout.content
    };

    menuData = {};

    constructor(menuData) {
        this.menuData = menuData;
    }

    content(){

        let SettingsBodyContainer = DOMHelper.makeObject('div', {
            classes: ['settings-body-container']
        });

        let menuList = DOMHelper.makeObject('ul', {
            classes: ['menu-list']
        });

        let menuDataKeys = Object.keys(this.menuData);

        for(let i = 0; i < menuDataKeys.length; i++) {
            
            let menuItem = DOMHelper.makeObject('li', {
                classes: ['menu-item']
            });

            let menuItemButton = DOMHelper.makeObject('button', {
                classes: ['btn-hellmione', 'menu-item-link'],
            });

            let iconClasses = this.menuData[menuDataKeys[i]].icon.split(' ');

            let icon = DOMHelper.makeObject('i', {
                classes: [iconClasses[0], iconClasses[1]]
            });

            menuItemButton.appendChild(icon);

            let menuItemText = DOMHelper.makeObject('span', {
                classes: ['menu-item-text'],
                innerHTML: this.menuData[menuDataKeys[i]].name
            });

            menuItemButton.appendChild(menuItemText);

            //ClickEvent
            menuItemButton.addEventListener('click', (e) => {

                e.preventDefault();

                console.log(this.menuData[menuDataKeys[i]].link);

                SettingsBodyContainer.innerHTML = '';
                let pageData = new Promise((resolve, reject) => { resolve({}); });

                if(this.menuData[menuDataKeys[i]].link != ''){

                    pageData = axios
                    .post(this.menuData[menuDataKeys[i]].link)
                    .then(response => {
                        return response.data;
                    })
                    .catch(error => {
                        console.log(error);
                    });
                }

                //Load Page
                SettingsBodyContainer.appendChild(this.navigationHeader());

                let method = this.methodMap[this.menuData[menuDataKeys[i]].name];

                pageData.then(pageData => {

                    let content = method(pageData);
                    SettingsBodyContainer.appendChild(content);
                });

            });

            menuItem.appendChild(menuItemButton);
            menuList.appendChild(menuItem);
        }

        SettingsBodyContainer.appendChild(menuList);

        return SettingsBodyContainer;
    }

    navigationHeader() {

        let navigationHeader = DOMHelper.makeObject('div', {
            classes: ['navigation-header']
        });

        let backToMenuButton = DOMHelper.makeObject('button', {
            classes: ['btn-hellmione', 'back-to-menu-button'],
            innerHTML: '<i class="fas fa-arrow-left"></i>'
        });

        navigationHeader.appendChild(backToMenuButton);

        backToMenuButton.addEventListener('click', (e) => {
            e.preventDefault();
            let windowContent = document.querySelector('#settings-modal .window-content');
            windowContent.innerHTML = '';
            windowContent.appendChild(this.content());
        });

        return navigationHeader;
    }

    
}