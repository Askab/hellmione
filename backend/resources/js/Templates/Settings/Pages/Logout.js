import DOMHelper from "../../../Helpers/DOMHelper";

export default class Logout {

    static content() {
        window.location.href = '/logout';

        let logoutSettingsContainer = DOMHelper.makeObject('div', {
            classes: ['logout-settings-container']
        });

        let logoutText = DOMHelper.makeObject('div', {
            classes: ['logout-text'],
            innerHTML: 'Logging out...'
        });

        logoutSettingsContainer.appendChild(logoutText);

        return logoutSettingsContainer;
    }
}