import DOMHelper from "../../../../Helpers/DOMHelper";
import GroupMuteHandler from "../../../../Handlers/Group/GroupMuteHandler";

export default class WindowMuteGroup {

    /** 
     * @todo REFACTOR
     */
    static build(groupId) {

        let container = DOMHelper.makeObject('div', {
            classes: ['window-mute-group-container']
        });

        let muteButtonsContainer = DOMHelper.makeObject('div', {
            classes: ['mute-buttons-container']
        });

        /**
         * Mute buttons
         */
        let mute5MinutesButton = DOMHelper.makeObject('button', {
            classes: ['mute-5-minutes-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 5
            },
            innerHTML: '5 minutes'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute5MinutesButton);

        let mute15MinutesButton = DOMHelper.makeObject('button', {
            classes: ['mute-15-minutes-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 15
            },
            innerHTML: '15 minutes'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute15MinutesButton);

        let mute30MinutesButton = DOMHelper.makeObject('button', {
            classes: ['mute-30-minutes-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 30
            },
            innerHTML: '30 minutes'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute30MinutesButton);

        let mute1HourButton = DOMHelper.makeObject('button', {
            classes: ['mute-1-hour-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 60
            },
            innerHTML: '1 hour'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute1HourButton);

        let mute4HourButton = DOMHelper.makeObject('button', {
            classes: ['mute-4-hour-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 240
            },
            innerHTML: '4 hour'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute4HourButton);

        let mute8HourButton = DOMHelper.makeObject('button', {
            classes: ['mute-8-hour-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 480
            },
            innerHTML: '8 hour'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute8HourButton);

        let mute12HourButton = DOMHelper.makeObject('button', {
            classes: ['mute-12-hour-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 720
            },
            innerHTML: '12 hour'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute12HourButton);

        let mute24HourButton = DOMHelper.makeObject('button', {
            classes: ['mute-24-hour-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 1440
            },
            innerHTML: '24 hour'
        });
        GroupMuteHandler.assignMuteButtonEvent(mute24HourButton);

        let muteForEverButton = DOMHelper.makeObject('button', {
            classes: ['mute-for-ever-button', 'btn-hellmione'],
            data: {
                id: groupId,
                minutes: 157784630 //300 years
            },
            innerHTML: 'For ever (300 years)'
        });
        GroupMuteHandler.assignMuteButtonEvent(muteForEverButton);

        muteButtonsContainer.appendChild(mute5MinutesButton);
        muteButtonsContainer.appendChild(mute15MinutesButton);
        muteButtonsContainer.appendChild(mute30MinutesButton);
        muteButtonsContainer.appendChild(mute1HourButton);
        muteButtonsContainer.appendChild(mute4HourButton);
        muteButtonsContainer.appendChild(mute8HourButton);
        muteButtonsContainer.appendChild(mute12HourButton);
        muteButtonsContainer.appendChild(mute24HourButton);
        muteButtonsContainer.appendChild(muteForEverButton);

        container.appendChild(muteButtonsContainer);

        return container;
    }
}